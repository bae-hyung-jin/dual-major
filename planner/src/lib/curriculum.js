// 교과과정표(몇 학년 몇 학기에 어떤 과목이 열리는지) 다루기.
// 항목 = { id, grade(학년), term, kind(이수구분), code, name, credit, major(어느 학과의 표인지, 모르면 ""),
//          subs(대치과목 이름들: 교과과정이 바뀌어서 이 과목 대신 듣는 과목) }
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

// "가, 나"처럼 적은 대치과목을 이름 목록으로. 자기 이름과 두 번 적은 이름은 뺌
function makeSubs(value, name) {
  const names = (Array.isArray(value) ? value : String(value ?? "").split(",")).map((sub) => String(sub).trim());
  return names.filter(
    (sub, i) => sub && !isSameSubject({ name: sub }, { name }) && names.findIndex((s) => isSameSubject({ name: s }, { name: sub })) === i,
  );
}

export function makeItem(raw, isDoubleMajor) {
  const grade = String(raw?.grade ?? "").replace(/\s|학년/g, "");
  const term = normalizeTerm(raw?.term);
  const kind = normalizeKind(raw?.kind, isDoubleMajor);
  const name = String(raw?.name ?? "").trim();
  const credit = parseCredit(raw?.credit);
  if (!/^[1-6]$/.test(grade) || !term || !kind || !name || credit === null) return null;
  const major = typeof raw.major === "string" ? raw.major : "";
  return {
    id: raw.id || makeId(), grade, term, kind, code: String(raw.code ?? "").trim(), name, credit, major,
    subs: makeSubs(raw.subs, name),
  };
}

// 학과 홈페이지나 엑셀·구글 시트에서 복사한 표 읽기. 칸은 탭, 줄은 줄바꿈으로 나뉘어 들어옴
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
  let tables = 0; // 제목 줄의 수. 둘 이상이면 다른 전공의 표가 섞였을 수 있음
  for (const cells of rows) {
    // "과목명"이 든 줄은 제목 줄. 칸 순서가 달라도 제목을 보고 찾음.
    // 학과 홈페이지는 "이수 구분"처럼 띄어 쓰므로 띄어쓰기를 없애고 비교함
    const titles = cells.map((cell) => cell.replace(/\s/g, ""));
    if (titles.some((title) => HEADERS.name.test(title))) {
      columns = Object.fromEntries(
        Object.entries(HEADERS).map(([key, pattern]) => [key, titles.findIndex((title) => pattern.test(title))]),
      );
      if (columns.grade >= 0) tables += 1; // 표 설명 글에도 "과목명"이 있어서 학년 칸까지 있을 때만 셈
      continue;
    }
    const raw = Object.fromEntries(Object.entries(columns).map(([key, index]) => [key, cells[index]]));
    if (!raw.name) continue; // 소제목이나 합계 줄
    const item = makeItem(raw, isDoubleMajor);
    if (item) items.push(item);
    else skipped.push(raw.name);
  }
  return { items, skipped, tables };
}

// ---------- 설정에서 고른 학과와 맞추기 ----------

// 설정에서 고른 전공들: [{ area: "주전공", name }, { area: "복수전공", name }]. 학과를 안 골랐으면 []
export function getMajors({ guide, majorType }) {
  if (!guide) return [];
  const majors = [{ area: "주전공", name: guide.major }];
  if (majorType === "double" && guide.second) majors.push({ area: "복수전공", name: guide.second });
  return majors;
}

const findMajor = (item, majors) => majors.find((m) => m.area === KINDS[item.kind]);

// 새로 넣는 과목에 어느 학과의 표인지 적어 둠. 나중에 학과를 바꿔도 다른 학과 과목이 섞이지 않음
export const tagMajor = (items, settings) => {
  const majors = getMajors(settings);
  return items.map((item) => ({ ...item, major: findMajor(item, majors)?.name ?? "" }));
};

// 과목을 전공별로 나눔. others = 교양처럼 전공이 아닌 과목, hidden = 지금 설정에 없는 학과의 과목
export function splitByMajor(items, settings) {
  const majors = getMajors(settings);
  if (majors.length === 0) return { sections: [], others: items, hidden: [] };
  const hidden = items.filter((i) => i.major && findMajor(i, majors)?.name !== i.major);
  const shown = items.filter((i) => !hidden.includes(i));
  return {
    sections: majors.map((m) => ({ ...m, items: shown.filter((i) => findMajor(i, majors) === m) })),
    others: shown.filter((i) => !findMajor(i, majors)),
    hidden,
  };
}

// 주전공과 복수전공에 이름이 같은 과목이 있어도 서로 덮어쓰지 않게 함
const isSameItem = (a, b) =>
  isSameSubject(a, b) && (a.major && b.major ? a.major === b.major : KINDS[a.kind] === KINDS[b.kind]);

// 이미 있는 과목이면 새 내용으로 바꾸고, 없으면 뒤에 붙임.
// 대치과목은 학교 표에 없어서 직접 적은 것이라, 표를 다시 넣어도 지우지 않음
export function mergeItems(items, incoming) {
  let result = items;
  for (const item of incoming) {
    const old = result.find((i) => isSameItem(i, item));
    result = old ? result.map((i) => (i === old ? { ...item, id: old.id, subs: item.subs.length > 0 ? item.subs : old.subs } : i)) : [...result, item];
  }
  return result;
}

// 과목 하나 고치기. { items } 또는 고칠 수 없으면 { error }
export function editItem(items, id, changes, settings) {
  const old = items.find((i) => i.id === id);
  let next = makeItem({ ...old, ...changes });
  if (!next) return { error: "과목명과 학점(숫자)을 확인해 주세요." };
  // 전공과목을 복수전공이나 교양으로 바꾸면 어느 학과의 표인지도 다시 정함
  if (KINDS[next.kind] !== KINDS[old.kind]) [next] = tagMajor([next], settings);
  if (items.some((i) => i.id !== id && isSameItem(i, next))) return { error: "같은 과목이 이미 있어요." };
  return { items: items.map((i) => (i.id === id ? next : i)) };
}

// 이 과목이나 대치과목을 들었는지: "이수" | "수강 중" | "다시 듣기"(F, N 등) | ""(아직)
export function getItemStatus(item, courses) {
  const taken = courses.filter((c) => isSameSubject(c, item) || item.subs.some((name) => isSameSubject(c, { name })));
  if (taken.some(isEarned)) return "이수";
  if (taken.some((c) => c.grade === "")) return "수강 중";
  return taken.length > 0 ? "다시 듣기" : "";
}

// 앞으로 들어야 하는 과목인지. 메인의 남은 학점처럼 수강 중인 과목은 들었다고 봄
export const isLeft = ({ status }) => status !== "이수" && status !== "수강 중";

export const isMust = ({ kind }) => kind.endsWith("필");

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
