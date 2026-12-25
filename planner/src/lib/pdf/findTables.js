// 한 쪽의 글자와 선에서 표를 찾아 줄과 칸으로 나눔.
// 결과 표 = { top, columns: [{ left, right }], rows: [[칸, 칸, ...], ...], guessed }
// 칸 = { text }. 합쳐진(병합된) 칸은 여러 자리에 "같은 객체"가 들어가서 === 로 알아볼 수 있음
import { groupNear } from "./readLines.js";

const byX = (a, b) => a.left - b.left;
const middle = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;

// ---------- 선이 있는 표 ----------

// 서로 닿는 가로선과 세로선끼리 묶음 = 표 하나씩
function groupTouchingLines({ across, down }) {
  const groups = [];
  const touches = (h, v) => v.at >= h.from - 3 && v.at <= h.to + 3 && h.at >= v.from - 3 && h.at <= v.to + 3;
  for (const v of down) {
    const own = { down: [v], across: across.filter((h) => touches(h, v)) };
    // 이미 만든 묶음과 같은 가로선을 쓰면 합침
    const same = groups.filter((g) => g.across.some((h) => own.across.includes(h)));
    for (const g of same) {
      own.down.push(...g.down);
      own.across = [...new Set([...own.across, ...g.across])];
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push(own);
  }
  return groups.filter((g) => g.across.length >= 2);
}

// 비슷한 위치의 선들을 한 줄로 보고 위치만 순서대로 돌려줌 (두 줄로 그은 테두리도 하나로)
const getEdges = (values) =>
  groupNear(values.sort((a, b) => a - b), (v) => v, 3).map(middle);

function makeLinedTable({ across, down }, texts) {
  // 한국 문서의 표는 왼쪽·오른쪽 테두리를 안 긋는 일이 많아서, 가로선의 끝도 테두리로 봄
  const xs = getEdges([...down.map((v) => v.at), ...across.flatMap((h) => [h.from, h.to])]);
  const ys = getEdges([...across.map((h) => h.at), Math.min(...down.map((v) => v.from)), Math.max(...down.map((v) => v.to))]);
  const columnCount = xs.length - 1;
  const rowCount = ys.length - 1;
  if (columnCount < 2 || rowCount < 2) return null;

  const hasDown = (x, y) => down.some((v) => Math.abs(v.at - x) < 3 && v.from <= y && v.to >= y);
  const hasAcross = (y, x) => across.some((h) => Math.abs(h.at - y) < 3 && h.from <= x && h.to >= x);

  // 옆 칸이나 윗 칸과의 사이에 선이 없으면 합쳐진 칸 → 같은 객체를 넣음
  const rows = [];
  for (let r = 0; r < rowCount; r++) {
    rows.push([]);
    for (let c = 0; c < columnCount; c++) {
      const x = (xs[c] + xs[c + 1]) / 2;
      const y = (ys[r] + ys[r + 1]) / 2;
      const left = c > 0 && !hasDown(xs[c], y) ? rows[r][c - 1] : null;
      const above = r > 0 && !hasAcross(ys[r], x) ? rows[r - 1][c] : null;
      const cell = left ?? above ?? { parts: [] };
      if (left && above && left !== above) {
        for (const row of rows) row.forEach((other, i) => { if (other === above) row[i] = left; });
      }
      rows[r].push(cell);
    }
  }

  const indexOf = (edges, value) => edges.findIndex((edge, i) => value >= edge && value < edges[i + 1]);
  const used = new Set();
  for (const text of texts) {
    const r = indexOf(ys, text.y);
    if (r < 0 || text.x < xs[0] || text.x > xs.at(-1)) continue;
    used.add(text);
    // 한 조각이 세로선을 넘어가면(칸 사이가 좁을 때) 선 자리에서 나눔
    for (const part of splitText(text, xs.slice(1, -1).filter((x) => hasDown(x, text.y)))) {
      const c = indexOf(xs, part.x);
      if (c >= 0) rows[r][c].parts.push(part);
    }
  }
  for (const cell of new Set(rows.flat())) cell.text = joinParts(cell.parts);

  const columns = xs.slice(1).map((right, i) => ({ left: xs[i], right }));
  return { top: ys[0], columns, rows, used, guessed: false };
}

function splitText(text, borders) {
  const crossed = borders.filter((x) => x > text.left + 3 && x < text.right - 3);
  if (crossed.length === 0 || !/\s/.test(text.text.trim())) return [text];
  const perLetter = (text.right - text.left) / text.text.length;
  const parts = new Map();
  [...text.text.matchAll(/\S+/g)].forEach((word) => {
    const left = text.left + word.index * perLetter;
    const right = left + word[0].length * perLetter;
    const slot = crossed.filter((x) => x < (left + right) / 2).length;
    const old = parts.get(slot);
    if (old) Object.assign(old, { text: `${old.text} ${word[0]}`, right, x: (old.left + right) / 2 });
    else parts.set(slot, { ...text, text: word[0], left, right, x: (left + right) / 2 });
  });
  return [...parts.values()];
}

// 칸 안의 글자 조각을 읽는 순서대로 이어 붙임
export function joinParts(parts) {
  const lines = groupLines(parts).map((line) => joinLine(line.parts));
  // 한글 과목명 아래에 영어 이름을 같이 적은 칸은 한글만 씀. 영어 이름은 위에 한글이 있는 긴 영어 줄에서 시작함
  const english = lines.findIndex((line, i) => i > 0 && /[가-힣]/.test(lines[i - 1]) && /^[A-Za-z][A-Za-z\s,&()\-:.']{7,}/.test(line));
  const korean = english > 0 && !lines.slice(english).some((line) => /[가-힣]/.test(line)) ? lines.slice(0, english) : lines;
  return korean.reduce((all, line) => {
    // 낱말 가운데에서 줄이 바뀌기도 해서 한글은 붙이고, 영어 낱말끼리만 띄움
    const space = /[A-Za-z]$/.test(all) && /^[A-Za-z]{2}/.test(line) ? " " : "";
    return all + space + line;
  }, "");
}

const joinLine = (parts) =>
  parts
    .sort(byX)
    .map((part, i) => (i > 0 && part.left - parts[i - 1].right > part.size * 0.2 ? " " : "") + part.text)
    .join("")
    .replace(/\s+/g, " ")
    .trim();

// 높이가 비슷한 글자들을 한 줄로 묶음
function groupLines(texts) {
  const sorted = [...texts].sort((a, b) => a.y - b.y);
  return groupNear(sorted, (t) => t.y, Math.max(2, (sorted[0]?.size ?? 10) * 0.45)).map((parts) => ({
    y: middle(parts.map((p) => p.y)),
    parts,
  }));
}

// ---------- 선이 없는 표: 글자가 놓인 자리로 짐작함 ----------

const squeeze = (text) => text.replace(/\s/g, "");
const isNameHeader = (text) => /^(교과목|과목)(명|명칭)?(\(.*\))?$/.test(squeeze(text));
const isCreditHeader = (text) => /^학점/.test(squeeze(text));

function makePlainTable(lines, headerIndex, endIndex) {
  const header = mergeClose(lines[headerIndex].parts);
  const upper = findUpperTitles(lines, headerIndex);
  const pieces = lines.slice(headerIndex + 1, endIndex).map((line) => ({ y: line.y, parts: mergeClose(line.parts) }));
  const columns = findColumns([...header, ...upper.filter((u) => !isSpanTitle(u.text))], pieces);

  const columnOf = (part) => {
    const distances = columns.map((c) => Math.max(c.left - part.x, part.x - c.right, 0));
    return distances.indexOf(Math.min(...distances));
  };
  const titles = columns.map(() => ({ text: "" }));
  for (const part of [...upper.filter((u) => !isSpanTitle(u.text)), ...header]) titles[columnOf(part)] = { text: part.text };
  // "1학기"처럼 여러 세로줄을 덮는 윗 제목은 가장 가까운 세로줄들에 붙임
  const spanTitles = upper.filter((u) => isSpanTitle(u.text)).map((u) => ({ x: u.x, cell: { text: u.text } }));
  const above = columns.map((column) => {
    const x = (column.left + column.right) / 2;
    return [...spanTitles].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0]?.cell ?? { text: "" };
  });

  // 학점 숫자가 있는 높이를 과목 한 줄로 봄. 과목명이 두 줄로 나뉘어도 학점은 하나뿐임
  const creditColumns = titles.flatMap((title, i) => (isCreditHeader(title.text) ? [i] : []));
  const inColumns = pieces.flatMap((line) => line.parts.map((part) => ({ part, column: columnOf(part) })));
  const creditYs = inColumns
    .filter(({ part, column }) => creditColumns.includes(column) && /^\d/.test(part.text))
    .map(({ part }) => part.y);
  const anchors = groupNear(creditYs.sort((a, b) => a - b), (y) => y, 3).map(middle);
  if (anchors.length === 0) return null;

  const gap = anchors.length > 1 ? (anchors.at(-1) - anchors[0]) / (anchors.length - 1) : 20;
  const isGroupColumn = (column) => /학년|학기|구분/.test(squeeze(titles[column].text));
  const onRow = (y) => anchors.some((anchor) => Math.abs(anchor - y) < 3);
  // 표 중간에 혼자 있는 "2학년 1학기" 같은 작은 제목
  const headings = pieces.filter(
    ({ y, parts }) => parts.length === 1 && !onRow(y) && !isGroupColumn(columnOf(parts[0])) && isHeading(parts[0].text),
  );
  const rows = anchors.map(() => columns.map(() => ({ text: "" })));
  let guessed = false;

  columns.forEach((_, column) => {
    const parts = inColumns
      .filter((p) => p.column === column && !headings.some((line) => line.parts.includes(p.part)))
      .map((p) => p.part)
      .sort((a, b) => a.y - b.y);
    // 학년처럼 여러 줄에 한 번만 적힌 칸은 어느 줄까지인지 짐작해서 채움
    const isSparse = parts.length < anchors.length * 0.6 || parts.some((p) => !onRow(p.y));
    if (isGroupColumn(column) && parts.length > 0 && parts.length < anchors.length && isSparse) {
      guessed = true;
      const cells = parts.map(({ text }) => ({ text }));
      spreadLabels(parts.map((p) => p.y), anchors, gap).forEach((label, r) => {
        if (label >= 0) rows[r][column] = cells[label];
      });
      return;
    }
    const byRow = anchors.map(() => []);
    for (const part of parts) {
      const distances = anchors.map((y) => Math.abs(y - part.y));
      const nearest = distances.indexOf(Math.min(...distances));
      if (distances[nearest] < gap) byRow[nearest].push(part);
    }
    byRow.forEach((rowParts, r) => (rows[r][column] = { text: joinParts(rowParts) }));
  });

  // 작은 제목은 그 자리에 한 줄로 끼워 넣음
  const all = [
    ...rows.map((cells, r) => ({ y: anchors[r], cells })),
    ...headings.map((line) => {
      const cell = { text: line.parts[0].text };
      return { y: line.y, cells: columns.map(() => cell) };
    }),
  ].sort((a, b) => a.y - b.y);
  return { top: lines[headerIndex].y, columns, rows: [above, titles, ...all.map((row) => row.cells)], guessed };
}

const isSpanTitle = (text) => /[1-6]학년|[12]학기/.test(squeeze(text));

// 제목 줄 바로 위에 "학년 | 1학기 | 2학기"처럼 제목이 더 있으면 같이 봄
function findUpperTitles(lines, headerIndex) {
  const found = [];
  for (let i = headerIndex - 1; i >= 0; i--) {
    const parts = mergeClose(lines[i].parts);
    const isTitle = parts.every((p) => /^(학년|학기|(이수)?구분|제?[12]학기|[1-6]학년)$/.test(squeeze(p.text)));
    if (!isTitle || lines[headerIndex].y - lines[i].y > 40) break;
    found.push(...parts);
  }
  return found;
}

// 위에서 아래로 훑었을 때 글자가 겹치는 자리 = 세로줄 하나
function findColumns(titles, pieces) {
  // 조각이 하나뿐인 줄은 "2학년" 같은 작은 제목일 수 있어서 빼고 봄
  const body = pieces.filter((line) => line.parts.length > 1).flatMap((line) => line.parts);
  const spans = [];
  for (const { left, right } of [...titles, ...body].sort(byX)) {
    if (spans.length > 0 && left < spans.at(-1).right + 1) spans.at(-1).right = Math.max(spans.at(-1).right, right);
    else spans.push({ left, right });
  }
  const inside = (span) => (part) => part.x >= span.left && part.x <= span.right;

  // 제목은 가운데, 과목명은 왼쪽에 있어서 안 겹치기도 함.
  // 제목 없는 자리는, 옆에 있는 "글자 없는 제목"과 한 세로줄로 합침
  for (let i = 0; i < spans.length; i++) {
    if (titles.some(inside(spans[i]))) continue;
    const next = [i + 1, i - 1].find((n) => spans[n] && titles.some(inside(spans[n])) && !body.some(inside(spans[n])));
    if (next === undefined) continue;
    const [a, b] = [spans[i], spans[next]];
    spans.splice(Math.min(i, next), 2, { left: Math.min(a.left, b.left), right: Math.max(a.right, b.right) });
    i = Math.min(i, next);
  }

  // 긴 과목명 때문에 두 세로줄이 붙어 버렸으면 제목들 사이에서 나눔
  return spans.flatMap((span) => {
    const inSpan = titles.filter(inside(span)).sort(byX);
    const cuts = inSpan.slice(1).map((title, i) => (inSpan[i].right + title.left) / 2);
    return [span.left, ...cuts].map((left, i) => ({ left, right: cuts[i] ?? span.right }));
  });
}

export const isHeading = (text) =>
  squeeze(text).length <= 20 && /[1-6]학년(?!도)|[12]학기|(전공|교양)(필수|선택)/.test(squeeze(text));

// 띄어쓰기 정도로 가까운 조각은 한 칸의 글자로 합침
function mergeClose(parts) {
  const merged = [];
  for (const part of [...parts].sort(byX)) {
    const last = merged.at(-1);
    if (last && part.left - last.right < part.size * 0.6) {
      const space = part.left - last.right > part.size * 0.2 ? " " : "";
      Object.assign(last, { text: last.text + space + part.text, right: part.right, x: (last.left + part.right) / 2 });
    } else merged.push({ ...part });
  }
  return merged;
}

// 합쳐진 칸의 글자(학년 등) 하나가 어느 줄부터 어느 줄까지인지 짐작함.
// 첫 글자가 첫 줄과 나란하면 칸의 첫 줄에 쓴 표, 아니면 칸의 가운데에 쓴 표로 봄
export function spreadLabels(labels, rows, gap) {
  if (Math.abs(labels[0] - rows[0]) > gap * 0.3) {
    const centered = splitByCenter(labels, rows);
    if (centered.cost <= gap * 0.3 * labels.length) return centered.result;
  }
  return rows.map((y) => labels.findLastIndex((label) => label <= y + gap / 2));
}

// 줄들을 글자 수만큼 이어진 묶음으로 나눌 때, 글자가 묶음의 가운데에서 가장 덜 벗어나는 방법을 찾음.
// best[k][n] = 앞의 n줄을 글자 k개로 나눴을 때 가장 작은 벗어남
function splitByCenter(labels, rows) {
  const best = labels.map(() => rows.map(() => ({ cost: Infinity, start: 0 })));
  labels.forEach((label, k) => {
    for (let end = k; end < rows.length; end++) {
      for (let start = k === 0 ? 0 : k; start <= (k === 0 ? 0 : end); start++) {
        const before = k === 0 ? 0 : best[k - 1][start - 1].cost;
        const cost = before + Math.abs((rows[start] + rows[end]) / 2 - label);
        if (cost < best[k][end].cost) best[k][end] = { cost, start };
      }
    }
  });
  const result = rows.map(() => -1);
  let end = rows.length - 1;
  for (let k = labels.length - 1; k >= 0 && end >= 0; k--) {
    const { start } = best[k][end];
    result.fill(k, start, end + 1);
    end = start - 1;
  }
  return { cost: best.at(-1)?.at(-1)?.cost ?? Infinity, result };
}

// ---------- 한 쪽 전체 ----------

// 결과: 위에서부터 차례로 [{ table } 또는 { text }(표 밖의 글)]
export function findTables({ texts, lines }) {
  const tables = groupTouchingLines(lines)
    .map((group) => makeLinedTable(group, texts))
    .filter(Boolean);
  const used = new Set(tables.flatMap((table) => [...table.used]));
  // 바깥 테두리만 있는 표처럼 선으로 못 나눈 것은 버리고, 그 안의 글자를 다시 자리로 나눠 봄
  const lined = tables.filter((t) => t.rows.some((row) => row.some((cell) => isNameHeader(cell.text))) || t.columns.length >= 4);
  for (const table of tables) if (!lined.includes(table)) for (const text of table.used) used.delete(text);

  const rest = groupLines(texts.filter((text) => !used.has(text)));
  const isHeader = (line) => {
    const parts = mergeClose(line.parts);
    return parts.some((p) => isNameHeader(p.text)) && parts.some((p) => isCreditHeader(p.text));
  };
  const headers = rest.flatMap((line, i) => (isHeader(line) ? [i] : []));
  const plain = headers.map((start, i) => makePlainTable(rest, start, headers[i + 1] ?? rest.length)).filter(Boolean);
  const loose = rest.slice(0, headers[0] ?? rest.length).map((line) => ({ top: line.y, text: joinLine(line.parts) }));

  return [...lined.map((table) => ({ top: table.top, table })), ...plain.map((table) => ({ top: table.top, table })), ...loose]
    .sort((a, b) => a.top - b.top);
}
