// 교과과정표(몇 학년 몇 학기에 어떤 과목이 열리는지) 다루기.
// 항목 = { id, grade(학년), term, kind(이수구분), code, name, credit }
import { TERMS } from "../data/constants.js";
import { isEarned, parseCredit } from "./calc.js";
import { isSameSubject, makeId } from "./course.js";

// 이수구분 → 영역
export const KINDS = {
  전필: "주전공", 전선: "주전공", 복필: "복수전공", 복선: "복수전공", 교필: "교양필수", 교선: "교양선택",
};

// "전공필수", "전필", "복수전필" 등을 위의 이름으로 맞춤.
// 복수전공 학과의 표에도 "전필"이라고 적혀 있어서, 복수전공 표로 넣으면 복필로 바꿈
export function normalizeKind(value, isDoubleMajor = false) {
  const text = String(value ?? "").replace(/\s/g, "");
  const must = /필/.test(text) ? "필" : /선/.test(text) ? "선" : "";
  if (!must || text.startsWith("교직")) return null;
  if (text.startsWith("교")) return `교${must}`;
  if (text.startsWith("복") || (isDoubleMajor && text.startsWith("전"))) return `복${must}`;
  return text.startsWith("전") ? `전${must}` : null;
}

function normalizeTerm(value) {
  const text = String(value ?? "").replace(/\s/g, "");
  if (text in TERMS) return text;
  return { 1: "10", 2: "20" }[text.replace("학기", "")] ?? null;
}

export function makeItem(raw, isDoubleMajor) {
  const grade = String(raw?.grade ?? "").replace(/\s|학년/g, "");
  const term = normalizeTerm(raw?.term);
  const kind = normalizeKind(raw?.kind, isDoubleMajor);
  const name = String(raw?.name ?? "").trim();
  const credit = parseCredit(raw?.credit);
  if (!/^[1-6]$/.test(grade) || !term || !kind || !name || credit === null) return null;
  return { id: raw.id || makeId(), grade, term, kind, code: String(raw.code ?? "").trim(), name, credit };
}

// 엑셀·구글 시트에서 복사한 표 읽기. 칸은 탭, 줄은 줄바꿈으로 나뉘어 들어옴
const HEADERS = {
  grade: /^학년$/, term: /^학기$/, kind: /^(이수)?구분$/, code: /번호|코드/, name: /과목명$/, credit: /^학점$/,
};
const DEFAULT_ORDER = { grade: 0, term: 1, kind: 2, name: 3, credit: 4, code: 5 };

export function parseCurriculumText(text, isDoubleMajor) {
  const rows = text
    .split(/\r?\n/)
    .map((line) => line.split(line.includes("\t") ? "\t" : ",").map((cell) => cell.trim()))
    .filter((cells) => cells.some(Boolean));

  let columns = DEFAULT_ORDER;
  const items = [];
  const skipped = [];
  for (const cells of rows) {
    // "과목명"이 든 줄은 제목 줄. 칸 순서가 달라도 제목을 보고 찾음
    if (cells.some((cell) => HEADERS.name.test(cell))) {
      columns = Object.fromEntries(
        Object.entries(HEADERS).map(([key, pattern]) => [key, cells.findIndex((cell) => pattern.test(cell))]),
      );
      continue;
    }
    const raw = Object.fromEntries(Object.entries(columns).map(([key, index]) => [key, cells[index]]));
    if (!raw.name) continue; // 소제목이나 합계 줄
    const item = makeItem(raw, isDoubleMajor);
    if (item) items.push(item);
    else skipped.push(raw.name);
  }
  return { items, skipped };
}

// 이미 있는 과목이면 새 내용으로 바꾸고, 없으면 뒤에 붙임
export function mergeItems(items, incoming) {
  let result = items;
  for (const item of incoming) {
    const old = result.find((i) => isSameSubject(i, item));
    result = old ? result.map((i) => (i === old ? { ...item, id: old.id } : i)) : [...result, item];
  }
  return result;
}

// 이 과목을 들었는지: "이수" | "수강 중" | "다시 듣기"(F, N 등) | ""(아직)
export function getItemStatus(item, courses) {
  const taken = courses.filter((c) => isSameSubject(c, item));
  if (taken.some(isEarned)) return "이수";
  if (taken.some((c) => c.grade === "")) return "수강 중";
  return taken.length > 0 ? "다시 듣기" : "";
}

// 학년·학기 순서로 묶기
export function groupItems(items) {
  const keys = [...new Set(items.map((i) => `${i.grade}-${i.term}`))].sort();
  return keys.map((key) => {
    const [grade, term] = key.split("-");
    return {
      key,
      label: `${grade}학년 ${TERMS[term]}`,
      items: items.filter((i) => i.grade === grade && i.term === term),
    };
  });
}
