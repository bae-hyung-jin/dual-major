// 학교 화면을 통째로 복사(Ctrl+A, Ctrl+C)해서 붙여 넣은 것 읽기.
// 성적, 비교과, 교과과정표 중 무엇인지 알아내서, 북마크가 보내는 것과 같은 모양으로 바꿈.
// 화면에 같이 있던 이름과 학번은 결과에 넣지 않아서 저장되지 않음
import { TERMS } from "../data/constants.js";
import { parseCurriculumText } from "./curriculum.js";
import { findExtraItems } from "./extra.js";

const squeeze = (text) => text.replace(/\s/g, "");
const clean = (node) => (node?.textContent ?? "").replace(/\s+/g, " ").trim();
const splitRows = (text) => text.split(/\r?\n/).map((line) => line.split("\t").map((cell) => cell.trim()));

const isCurriculumTitle = (cells) => {
  const titles = cells.map(squeeze);
  return titles.includes("학년") && titles.some((title) => title.endsWith("과목명"));
};

// ---------- 교과과정표 ----------

// 붙여 넣은 것에 표 모양(HTML)이 들어 있으면 표 제목과 연도까지 알 수 있음.
// 북마크의 curriculum.js와 같은 방법. doc은 화면에 붙이지 않은 문서라 안의 코드가 실행되지 않음
function findTablesInPage(doc) {
  return [...doc.querySelectorAll("table")].flatMap((table) => {
    const rows = [...table.rows].map((row) => [...row.cells].map(clean));
    if (!isCurriculumTitle(rows[0] ?? [])) return [];
    const form = table.closest("form");
    const opened = [...(form?.querySelectorAll("select[name=findYear] option") ?? [])].find((o) => o.defaultSelected);
    return [{
      title: clean(form?.querySelector("label[for=findYear]")).replace(/\s*검색할.*$/, ""),
      year: opened?.value ?? "",
      text: rows.map((row) => row.join("\t")).join("\n"),
    }];
  });
}

// 글자만 있으면 제목 줄부터 칸(탭)이 이어지는 데까지가 표 하나. 표 이름은 바로 위의 "…교과과정" 줄.
// 연도는 북마크의 "복사하기"로 복사했을 때만 표 이름 앞에 "2022년 "처럼 적혀 있음
function findTablesInText(text) {
  const tables = [];
  let title = "";
  let lines = null;
  for (const cells of splitRows(text)) {
    if (isCurriculumTitle(cells)) {
      lines = [];
      tables.push({ title, lines });
      title = "";
    }
    if (cells.length > 1) {
      lines?.push(cells.join("\t"));
    } else if (cells[0]) {
      lines = null;
      const name = cells[0].match(/^.*교과과정(?!표)/)?.[0];
      if (name) title = name;
    }
  }
  return tables.map((table) => {
    const [, year = "", name] = table.title.match(/^(?:(20\d\d)년 )?(.*)$/);
    return { title: name, year, text: table.lines.join("\n") };
  });
}

// ---------- 성적 ----------

const GRADE_COLUMNS = {
  subjtNm: /과목명$/, cmpsjCdt: /^(취득)?학점$/, cmpsjGradeGrdCd: /^(취득)?(성적|등급)$/,
  cmpsjDivCd: /^(이수)?구분$/, subjtCd: /(과목|학수)(번호|코드)$/, syy: /^(학년도|년도|연도)$/, smtNm: /^학기$/,
};
// 이수구분 이름 → 포털의 코드
const KIND_CODES = {
  전공필수: "01", 전필: "01", 전공선택: "02", 전선: "02", 교양필수: "03", 교필: "03", 교양선택: "04", 교선: "04",
  일반선택: "06", 일선: "06", 복수전공필수: "09", 복필: "09", 복수전공선택: "52", 복선: "52",
};
const TERM_NAMES = Object.values(TERMS).join("|");

function findGradeRows(text) {
  const rows = [];
  let columns = null;
  let semester = {};
  for (const cells of splitRows(text)) {
    const titles = cells.map(squeeze);
    const found = Object.entries(GRADE_COLUMNS).map(([key, name]) => [key, titles.findIndex((t) => name.test(t))]);
    const next = Object.fromEntries(found.filter(([, index]) => index >= 0));
    if ("subjtNm" in next && "cmpsjCdt" in next && "cmpsjGradeGrdCd" in next) {
      columns = next;
      continue;
    }
    // 표 위에 적힌 학기. "2026학년도 2학기", "2026년 여름학기"
    const heading = titles.join("").match(new RegExp(`(20\\d\\d)(?:학년도|년도|년)?(${TERM_NAMES})`));
    if (cells.length < 3) {
      if (heading) semester = { syy: heading[1], smtNm: heading[2] };
      continue;
    }
    if (!columns) continue;
    const row = Object.fromEntries(Object.entries(columns).map(([key, index]) => [key, cells[index] ?? ""]));
    if (!row.subjtNm || !row.cmpsjCdt) continue; // 합계 줄
    if (row.syy) row.syy = row.syy.match(/20\d\d/)?.[0] ?? "";
    rows.push({ ...semester, ...row, cmpsjDivCd: KIND_CODES[squeeze(row.cmpsjDivCd ?? "")] ?? "" });
  }
  return rows;
}

// ---------- 무엇인지 알아내기 ----------

function readJson(text) {
  if (!/^\s*[[{]/.test(text)) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// 내 PC에서 쓰는 가져오기(scripts/my-import.mjs)가 복사해 둔 것. 성적과 비교과가 같이 들어 있음
function readAll({ grades, extra }) {
  const found = { ...(grades && { grades }), ...(extra && { extra }) };
  return Object.keys(found).length > 0 ? found : null;
}

// text = 붙여 넣은 글자, doc = 같이 온 HTML을 읽은 문서(없으면 null).
// 결과: { grades | extra | curriculum: 북마크가 보내는 것과 같은 모양 }. 아무것도 못 찾으면 null
export function readPaste(text, doc = null) {
  const data = readJson(text);
  if (data?.app === "seowon-credit-all") return readAll(data);
  if (data) return { grades: data }; // 북마크의 "복사하기"나 포털 응답

  const extra = findExtraItems(text);
  if (extra.length > 0) return { extra: { items: extra } };

  const grades = findGradeRows(text);
  if (grades.length > 0) return { grades: { dsSgra211: grades } };

  const inPage = doc ? findTablesInPage(doc) : [];
  const tables = (inPage.length > 0 ? inPage : findTablesInText(text)).filter(
    (table) => parseCurriculumText(table.text, false).items.length > 0,
  );
  return tables.length > 0 ? { curriculum: { isPasted: true, tables } } : null;
}
