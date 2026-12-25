// PDF의 그리기 명령에서 가로선과 세로선만 골라냄. 표의 칸을 알아내는 데 씀.
// 결과: { across: [{ at: y, from: x1, to: x2 }], down: [{ at: x, from: y1, to: y2 }] }

const MOVE = 0;
const LINE = 1;
const POINT_COUNT = { 0: 1, 1: 1, 2: 3, 3: 2, 4: 0 }; // 명령마다 따라오는 점의 수 (2, 3은 곡선, 4는 닫기)
const THIN = 3; // 이보다 얇은 네모는 선으로 봄. 엑셀은 선을 얇은 네모로 칠하기도 함
const CLOSE = 4;

export function readLines({ fnArray, argsArray }, OPS, view) {
  const strokes = new Set([
    OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke,
  ]);
  const fills = new Set([OPS.fill, OPS.eoFill]);
  const segments = { across: [], down: [] };

  let matrix = view; // 지금 좌표를 화면 좌표로 바꾸는 변환. 명령에 따라 바뀌고, save/restore로 되돌아감
  const saved = [];
  fnArray.forEach((fn, i) => {
    const args = argsArray[i];
    if (fn === OPS.save) saved.push(matrix);
    else if (fn === OPS.restore) matrix = saved.pop() ?? view;
    else if (fn === OPS.transform) matrix = multiply(matrix, args);
    else if (fn === OPS.paintFormXObjectBegin) {
      saved.push(matrix);
      if (args[0]) matrix = multiply(matrix, args[0]);
    } else if (fn === OPS.paintFormXObjectEnd) matrix = saved.pop() ?? view;
    else if (fn === OPS.constructPath && args[1]?.[0]) {
      const [paint, [data]] = args;
      if (strokes.has(paint)) for (const shape of toShapes(data, matrix)) addEdges(segments, shape);
      else if (fills.has(paint)) for (const shape of toShapes(data, matrix)) addThinBox(segments, shape);
    }
  });
  return { across: joinSegments(segments.across), down: joinSegments(segments.down) };
}

const multiply = ([a, b, c, d, e, f], [a2, b2, c2, d2, e2, f2]) => [
  a * a2 + c * b2, b * a2 + d * b2, a * c2 + c * d2, b * c2 + d * d2, a * e2 + c * f2 + e, b * e2 + d * f2 + f,
];

// 숫자가 줄줄이 든 배열을 점들의 목록으로 바꿈
function toShapes(data, [a, b, c, d, e, f]) {
  const shapes = [];
  let points = [];
  for (let i = 0; i < data.length; ) {
    const command = data[i++];
    if (command === MOVE) shapes.push((points = []));
    if (command === CLOSE && points.length > 0) points.push(points[0]);
    for (let n = 0; n < (POINT_COUNT[command] ?? 0); n++, i += 2) {
      const point = { x: a * data[i] + c * data[i + 1] + e, y: b * data[i] + d * data[i + 1] + f };
      points.push(command === MOVE || command === LINE ? point : { ...point, curved: true });
    }
  }
  return shapes;
}

function addEdges({ across, down }, points) {
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]];
    if (q.curved) continue;
    if (Math.abs(p.y - q.y) < 0.5) across.push(segment((p.y + q.y) / 2, p.x, q.x));
    else if (Math.abs(p.x - q.x) < 0.5) down.push(segment((p.x + q.x) / 2, p.y, q.y));
  }
}

function addThinBox({ across, down }, points) {
  if (points.length < 3 || points.some((p) => p.curved)) return;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  if (bottom - top <= THIN && right - left > THIN) across.push(segment((top + bottom) / 2, left, right));
  else if (right - left <= THIN && bottom - top > THIN) down.push(segment((left + right) / 2, top, bottom));
}

const segment = (at, a, b) => ({ at, from: Math.min(a, b), to: Math.max(a, b) });

// 칸마다 따로 그어진 선이나 점선을 긴 선 하나로 이어 붙임
function joinSegments(segments) {
  const joined = [];
  const sorted = segments.filter((s) => s.to - s.from > 0.5).sort((a, b) => a.at - b.at || a.from - b.from);
  for (const group of groupNear(sorted, (s) => s.at, 1)) {
    let last = null;
    for (const s of group.sort((a, b) => a.from - b.from)) {
      if (last && s.from <= last.to + 4) last.to = Math.max(last.to, s.to);
      else joined.push((last = { ...s }));
    }
  }
  return joined.filter((s) => s.to - s.from > 5);
}

// 크기순으로 정렬된 것들을, 바로 앞과 gap보다 멀어지는 곳에서 끊어 묶음
export function groupNear(sorted, getValue, gap) {
  const groups = [];
  let previous = -Infinity;
  for (const item of sorted) {
    if (getValue(item) - previous > gap) groups.push([]);
    groups.at(-1).push(item);
    previous = getValue(item);
  }
  return groups;
}
