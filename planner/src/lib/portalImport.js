// 포털 성적 응답(JSON)을 이 앱의 과목 모양으로 바꿈.
// 과목명·학점·성적·이수구분·학기만 꺼내 쓰고 학번, 점수 같은 나머지는 버림.
import { PORTAL_AREA_CODES, TERMS } from "../data/constants.js";
import { getEarnedCredits } from "./calc.js";
import { makeCourse } from "./course.js";

// 응답이 어떤 이름으로 감싸져 있어도, 과목명(subjtNm)이 든 줄을 안쪽까지 찾아서 모음
function findRows(value) {
  if (Array.isArray(value)) return value.flatMap(findRows);
  if (value && typeof value === "object") {
    return "subjtNm" in value ? [value] : Object.values(value).flatMap(findRows);
  }
  return [];
}

// 학기 코드(smtCd)가 있으면 그대로, 없으면 학기 이름(smtNm)으로 코드를 찾음
function findTerm(row) {
  if (String(row.smtCd) in TERMS) return String(row.smtCd);
  const name = String(row.smtNm ?? "").replace(/\s/g, "");
  return Object.keys(TERMS).find((code) => name.endsWith(TERMS[code])) ?? "";
}

const fail = (error) => ({ courses: [], skipped: [], failed: [], creditGap: 0, error });

// 붙여 넣은 글자 읽기. 북마크에서 복사한 것과 포털 응답을 그대로 복사한 것 둘 다 됨
export function parsePortalJson(text) {
  if (!text.trim()) return fail("복사한 내용을 붙여 넣어 주세요.");

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return fail("성적 데이터가 아니에요. 처음부터 끝까지 복사했는지 확인해 주세요.");
  }
  return parsePortalData(data);
}

// 결과: { courses: 바꾼 과목들, skipped: 못 읽은 과목명들, failed: 못 읽은 학기들,
//        creditGap: 학교가 센 취득학점과의 차이, error: 안내 문구 또는 "" }
export function parsePortalData(data) {
  const rows = findRows(data);
  if (rows.length === 0) {
    return fail("과목이 들어 있지 않아요. 포털의 학기별 성적인지 확인해 주세요.");
  }

  const courses = [];
  const skipped = [];
  for (const row of rows) {
    const course = makeCourse({
      year: row.syy,
      term: findTerm(row),
      code: row.subjtCd,
      name: row.subjtNm,
      credit: row.cmpsjCdt,
      grade: row.cmpsjGradeGrdCd,
      // 1처럼 앞의 0이 빠져서 와도 "01"로 맞춤
      area: PORTAL_AREA_CODES[String(row.cmpsjDivCd ?? "").padStart(2, "0")],
    });
    if (course) courses.push(course);
    else skipped.push(String(row.subjtNm || "이름 없는 과목"));
  }

  const failed = Array.isArray(data?.failed) ? data.failed.map(String) : [];
  const schoolCredits = data?.schoolCredits;
  const creditGap = Number.isFinite(schoolCredits) ? schoolCredits - getEarnedCredits(courses) : 0;
  return { courses, skipped, failed, creditGap, error: "" };
}
