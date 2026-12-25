// 표에서 과목을 찾아냄. 제목 줄("과목명", "학점" 등)을 보고 어느 칸이 무엇인지 알아냄.
// 과목 = { id, page, grade, term, kind, code, name, credit }. 모르는 값은 짐작하지 않고 ""로 둠 → 화면에서 사용자가 고름
import { makeId, nameKey } from "../course.js";
import { normalizeKind } from "../curriculum.js";
import { isHeading } from "./findTables.js";

const squeeze = (text) => text.replace(/\s/g, "");

// 제목 글자 → 칸의 역할. 위에서부터 먼저 맞는 것을 씀
const ROLES = [
  ["skip", /영문|이론|실습|실기|시간|시수|강의|설계|비고|^계$|담당|선수/],
  ["gradeTerm", /학년.*학기/],
  ["grade", /학년$/],
  ["term", /학기$/],
  ["code", /번호|코드/],
  ["name", /^(교과목|과목|교과)(명|명칭)?(\(.*\))?$/],
  ["credit", /^(이수)?학점/],
  ["kind", /구분|^이수$|^영역$/],
];
const getRole = (text) => {
  const title = squeeze(text);
  // "학점(이론-실습)"이나 "학점/시수"처럼 학점이 앞에 있으면 학점 칸. 값은 "3(2-2)"처럼 학점이 먼저 나옴
  if (/^(이수)?학점/.test(title)) return "credit";
  return ROLES.find(([, pattern]) => pattern.test(title))?.[0] ?? null;
};

const hasRole = (row, role) => row.some((cell) => getRole(cell.text) === role);

// ---------- 제목 줄 읽기 ----------

// from번째 줄부터 제목 줄을 찾아서, 어느 세로줄이 무슨 칸인지 정리함
function findHeader(table, from) {
  const first = table.rows.findIndex((row, r) => r >= from && hasRole(row, "name"));
  if (first < 0) return null;

  // 제목이 두세 줄일 수 있음: 과목명 칸과 합쳐져 있거나, 제목 글자가 둘 이상 더 있는 줄까지
  const nameCell = table.rows[first].find((cell) => getRole(cell.text) === "name");
  let last = first;
  while (last + 1 < table.rows.length) {
    const next = table.rows[last + 1];
    const titles = new Set(next.filter((cell) => getRole(cell.text)));
    if (!next.includes(nameCell) && titles.size < 2) break;
    last++;
  }
  const rows = table.rows.slice(from, last + 1);
  if (!rows.some((row) => hasRole(row, "credit"))) return null;
  // "분반" 칸이 있으면 교과과정표가 아니라 그 학기의 강의시간표
  if (rows.some((row) => row.some((cell) => /분반/.test(cell.text)))) return null;

  const columns = table.columns.map((_, c) => {
    const titles = [...new Set(rows.map((row) => row[c]))].map((cell) => cell.text).filter(Boolean);
    // 가장 아래 제목을 먼저 보고, 모르겠으면 윗 제목과 이어서 봄 ("교과목" 아래 "명")
    const role = getRole(titles.at(-1) ?? "") ?? getRole(titles.slice(-2).join(""));
    return { role, above: titles.join(" "), cell: rows.at(-1)[c] };
  });
  return { end: last + 1, blocks: makeBlocks(columns) };
}

// 1학기와 2학기를 옆으로 나란히 놓은 표는 과목명 칸이 둘 이상 → 과목명마다 한 덩어리(block)로 나눔
function makeBlocks(columns) {
  // 같은 역할이 이어진 세로줄은 한 칸으로 묶음 (예: "구분" 아래 "전공 | 필수")
  const groups = {};
  columns.forEach(({ role, cell }, c) => {
    if (!role || role === "skip") return;
    const list = (groups[role] ??= []);
    const isNext = list.at(-1)?.at(-1) === c - 1 && (columns[c - 1].cell === cell || role === "kind");
    if (isNext) list.at(-1).push(c);
    else list.push([c]);
  });

  return groups.name.map((name, i) => {
    const block = { name };
    for (const [role, list] of Object.entries(groups)) {
      if (role === "name") continue;
      if (list.length === groups.name.length) block[role] = list[i];
      else if (list.length === 1) block[role] = list[0]; // 여러 덩어리가 같이 쓰는 칸 (맨 왼쪽의 학년 등)
      else {
        const distance = (group) => Math.abs(group[0] - name[0]);
        block[role] = [...list].sort((a, b) => distance(a) - distance(b))[0];
      }
    }
    return { ...block, ...readHeading(columns[name[0]].above) };
  });
}

// ---------- 값 읽기 ----------

// "3학년 1학기 전공필수" 같은 글에서 알 수 있는 것만 꺼냄
export function readHeading(text) {
  const title = squeeze(text);
  const found = {};
  const grade = title.match(/([1-6])학년(?!도)/);
  const term = title.match(/([12])학기/);
  const kind = title.match(/(복수전공|전공|교양)(필수|선택)/);
  if (grade) found.headGrade = grade[1];
  if (term) found.headTerm = `${term[1]}0`;
  if (kind) found.headKind = normalizeKind(kind[0]);
  return found;
}

// 숫자가 딱 하나일 때만 믿음. "1~4", "전학년", "1,2"는 "" → 사용자가 고름
const readGrade = (text) => {
  const digits = text.match(/\d/g) ?? [];
  return digits.length === 1 && /[1-6]/.test(digits[0]) ? digits[0] : "";
};
const readTerm = (text) => {
  const digits = text.match(/\d/g) ?? [];
  return digits.length === 1 && /[12]/.test(digits[0]) ? `${digits[0]}0` : "";
};
const readGradeTerm = (text) => {
  const match = squeeze(text).match(/^\D*([1-6])\D{1,4}([12])\D*$/);
  return match ? [match[1], `${match[2]}0`] : ["", ""];
};
// "3", "3.0", "3(2-2)", "3-2-2" → "3"
const readCredit = (text) => {
  const match = squeeze(text).match(/^(\d{1,2}(?:\.\d)?)(?!\d)/);
  return match && Number(match[1]) > 0 && Number(match[1]) <= 30 ? String(Number(match[1])) : "";
};
const readKind = (text) => {
  const word = squeeze(text);
  if (/^(필수|필)$/.test(word)) return "전필"; // 학과 표에서 그냥 "필수"는 전공필수
  if (/^(선택|선)$/.test(word)) return "전선";
  return normalizeKind(word) ?? "";
};

const isTotal = (text) => /^(소|합|총|누|학점)?계$|^(소계|합계|총계)|학점계$/.test(squeeze(text));

// ---------- 표 하나, 문서 전체 ----------

// state: 앞줄이나 앞쪽에서 이어지는 값. 쪽이 넘어가도 학년이 이어짐
function readTable(table, state, page) {
  const courses = [];
  let header = findHeader(table, 0);
  // 다음 쪽으로 이어진 표는 제목 줄이 없기도 함 → 앞쪽 표의 제목을 세로줄 위치로 맞춰서 씀
  if (!header && state.previous) header = { end: 0, blocks: alignBlocks(state.previous, table) };
  if (!header) return courses;

  let { blocks } = header;
  for (let r = header.end; r < table.rows.length; r++) {
    const row = table.rows[r];
    if (hasRole(row, "name")) {
      const next = findHeader(table, r);
      if (next) {
        blocks = next.blocks;
        r = next.end - 1;
        continue;
      }
    }

    const filled = [...new Set(row)].filter((cell) => cell.text);
    if (filled.length === 1 && isHeading(filled[0].text)) {
      applyHeading(state, readHeading(filled[0].text));
      continue;
    }
    if (filled.some((cell) => isTotal(cell.text))) continue;
    blocks.forEach((block, b) => {
      const course = readCourse(row, block, state, b);
      if (course) courses.push({ id: makeId(), page, ...course });
    });
  }
  state.previous = { blocks, columns: table.columns };
  return courses;
}

function readCourse(row, block, state, blockIndex) {
  const textOf = (role) => [...new Set((block[role] ?? []).map((c) => row[c]))].map((cell) => cell.text).join("");
  const name = textOf("name");
  const creditText = (block.credit ?? []).map((c) => row[c].text).find(Boolean) ?? "";

  // 비어 있으면 1) 표나 덩어리의 제목 2) 바로 윗줄의 값을 이어 씀
  const last = (state.last[blockIndex] ??= {});
  const pick = (role, read, head) => {
    const text = textOf(role);
    if (text) last[role] = read(text);
    return text ? last[role] : (block[head] ?? state[head] ?? last[role] ?? "");
  };
  let grade = pick("grade", readGrade, "headGrade");
  let term = pick("term", readTerm, "headTerm");
  const [grade2, term2] = pick("gradeTerm", readGradeTerm, "none") || ["", ""];
  grade ||= grade2;
  term ||= term2;
  const kind = pick("kind", readKind, "headKind");

  // 과목 줄이 아님: 이름이 없거나, 학점 칸까지 합쳐진 안내 글
  if (!name || !/[가-힣A-Za-z]/.test(name)) return null;
  if (block.credit && row[block.credit[0]] === row[block.name[0]]) return null;
  // 학점이 비었어도 과목 코드나 이수구분이 있으면 과목으로 보고, 학점은 사용자가 채우게 비워 둠
  if (!creditText && !textOf("code") && !readKind(textOf("kind"))) return null;
  return { grade, term, kind, code: squeeze(textOf("code")), name, credit: readCredit(creditText) };
}

// 새 제목이 나오면 이어 쓰던 값은 잊음
function applyHeading(state, heading) {
  Object.assign(state, heading);
  if (heading.headGrade && !heading.headTerm) state.headTerm = undefined;
  if (Object.keys(heading).length > 0) state.last = [];
}

function alignBlocks({ blocks, columns }, table) {
  const move = (c) => {
    if (columns.length === table.columns.length) return c; // 칸 수가 같으면 순서대로
    const x = (columns[c].left + columns[c].right) / 2;
    return table.columns.findIndex(({ left, right }) => x >= left && x <= right);
  };
  return blocks.flatMap((block) => {
    const moved = Object.fromEntries(
      Object.entries(block).map(([key, value]) => [key, Array.isArray(value) ? value.map(move).filter((c) => c >= 0) : value]),
    );
    return moved.name.length > 0 && moved.credit?.length > 0 ? [moved] : [];
  });
}

// 문서 전체에서 과목 찾기. pages = [{ number, parts: findTables의 결과 }]
// 결과: { courses, repeated: 두 번 나와서 하나로 합친 수, guessed: 선이 없어 학년 등을 짐작했는지 }
export function findCourses(pages) {
  const state = { last: [], previous: null };
  const all = [];
  let guessed = false;
  for (const { number, parts } of pages) {
    for (const part of parts) {
      if (part.table) {
        const found = readTable(part.table, state, number);
        guessed ||= part.table.guessed && found.length > 0;
        all.push(...found);
      } else if (isHeading(part.text)) applyHeading(state, readHeading(part.text));
    }
  }

  // 표가 여러 번 나오는 문서도 있어서, 같은 과목은 처음 것만 남김
  const seen = new Set();
  const courses = all.filter((course) => {
    const key = nameKey(course.name);
    return !seen.has(key) && seen.add(key);
  });
  return { courses, repeated: all.length - courses.length, guessed };
}
