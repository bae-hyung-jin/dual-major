// 과목 하나의 모양을 정하고 만드는 함수들.
// 과목 = { id, year, term, code, name, credit, grade, area, geArea }
import { AREAS, GE_AREA_BY_COURSE, GE_AREAS, GRADE_POINTS, RETAKE_MAX_POINT, TERMS } from "../data/constants.js";
import { countsForGpa, isEarned, normalizeGrade, parseCredit } from "./calc.js";

let count = 0;
export const makeId = () => `${Date.now().toString(36)}-${count++}-${Math.random().toString(36).slice(2, 8)}`;

// 과목명 비교용: 전각 글자(ＳＵ), 로마 숫자(Ⅰ)를 보통 글자로 바꾸고 띄어쓰기와 줄표를 없앰
// → "ＳＵ 인성코칭Ⅰ"과 "SU인성코칭I"을 같은 과목으로 봄
export const nameKey = (name) =>
  name.normalize("NFKC").replace(/[\s\-‐-―]/g, "").toUpperCase();

const geAreaByKey = Object.fromEntries(
  Object.entries(GE_AREA_BY_COURSE).map(([name, geArea]) => [nameKey(name), geArea]),
);

// 대영역 추천. 교양선택은 균형교양, 교양필수는 과목명으로 찾고, 모르면 ""(사용자가 고름)
export function suggestGeArea(name, area) {
  if (area === "교양선택") return "균형교양";
  if (area === "교양필수") return geAreaByKey[nameKey(name)] ?? "";
  return "";
}

// 어디서 온 데이터든(입력칸, 저장소, 포털) 같은 모양으로 맞춤. 쓸 수 없는 값이면 null
export function makeCourse(raw) {
  const name = String(raw?.name ?? "").trim();
  const credit = parseCredit(raw?.credit);
  const grade = normalizeGrade(raw?.grade);
  if (!name || credit === null || grade === null) return null;

  const hasSemester = /^\d{4}$/.test(String(raw.year ?? "")) && String(raw.term) in TERMS;
  const area = AREAS.includes(raw.area) ? raw.area : "";
  const isGe = area.startsWith("교양");
  return {
    id: raw.id || makeId(),
    year: hasSemester ? String(raw.year) : "",
    term: hasSemester ? String(raw.term) : "",
    code: String(raw.code ?? ""), // 교과목 코드. 직접 입력한 과목은 빈 글자
    name,
    credit,
    grade,
    area,
    // geArea가 아예 없으면 추천값을 넣고, 사용자가 비워 둔 ""은 그대로 둠
    geArea: !isGe ? "" : GE_AREAS.includes(raw.geArea) || raw.geArea === "" ? raw.geArea : suggestGeArea(name, area),
  };
}

// 같은 과목 찾기: 1) 같은 학기에서 코드나 이름이 같은 것 2) 학기 미정 중 이름이 같은 것
export function findSameCourse(courses, target) {
  const sameName = (c) => nameKey(c.name) === nameKey(target.name);
  const same = (c) => (c.code && target.code ? c.code === target.code : sameName(c));
  return (
    courses.find((c) => c.year === target.year && c.term === target.term && same(c)) ??
    courses.find((c) => !c.year && sameName(c))
  );
}

// 불러온 과목을 원래 목록에 합침. 같은 과목이면 새로 넣지 않고 덮어써서 두 번 불러와도 안 겹침
export function mergeCourses(courses, incoming) {
  let result = courses;
  for (const course of incoming) {
    const old = findSameCourse(result, course);
    result = old
      ? result.map((c) => (c.id === old.id ? { ...course, id: old.id } : c))
      : [...result, course];
  }
  return result;
}

// 학기가 달라도 같은 과목인지. 교육과정이 바뀌면 코드만 달라지기도 해서 이름이 같아도 같은 과목으로 봄
export const isSameSubject = (a, b) =>
  Boolean(a.code && a.code === b.code) || nameKey(a.name) === nameKey(b.name);

const semesterKey = (course) => `${course.year}-${course.term}`;
const hasLaterOne = (courses, course) =>
  Boolean(course.year) &&
  courses.some((c) => countsForGpa(c) && isSameSubject(c, course) && semesterKey(c) > semesterKey(course));

// 재수강했는데 예전 성적이 아직 평점에 들어가 있는 과목들. 학교에서는 예전 성적이 R로 바뀜
export const findOldRetakes = (courses) =>
  courses.filter((c) => countsForGpa(c) && hasLaterOne(courses, c));

// 앞으로 재수강할 수 있는 과목들 (C+ 이하이고 아직 다시 안 들은 것)
export const findRetakable = (courses) =>
  courses.filter(
    (c) => countsForGpa(c) && GRADE_POINTS[c.grade] <= RETAKE_MAX_POINT && !hasLaterOne(courses, c),
  );

// 수강 중인 과목을 모두 통과(P)했다고 본 목록.
// 이미 이수한 과목을 재수강하는 중이면 학점이 두 번 세어지니까 그대로 둠
export const assumePassed = (courses) =>
  courses.map((c) => {
    const alreadyEarned = courses.some((other) => isEarned(other) && isSameSubject(other, c));
    return c.grade === "" && !alreadyEarned ? { ...c, grade: "P" } : c;
  });
