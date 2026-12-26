// 계산만 하는 함수 모음. 화면(React)과 상관없어서 따로 테스트할 수 있음.
import { GE_AREAS, GRADE_POINTS, GRADES, TERMS } from "../data/constants.js";

// 성적 글자를 하나로 맞춤: " a0 " → "A", "NP" → "N"
// 앱이 모르는 성적이면 null, 빈칸이면 ""(아직 성적이 안 나온 과목)
export function normalizeGrade(value) {
  const text = String(value ?? "").normalize("NFKC").trim().toUpperCase();
  if (text === "") return "";
  if (text === "NP") return "N";
  const grade = text.replace(/^([ABCD])[0O]$/, "$1"); // A0, AO → A
  return GRADES.includes(grade) ? grade : null;
}

// 학점이 0보다 큰 진짜 숫자인지 검사. 아니면 null (NaN이 합계에 섞이는 걸 막음)
export function parseCredit(value) {
  const credit = Number(String(value ?? "").trim());
  return Number.isFinite(credit) && credit > 0 && credit <= 30 ? credit : null;
}

// 평점 계산에 들어가는 과목인지 (P, I, N, R, W, 성적 미정은 빠짐. F는 0점으로 들어감)
export const countsForGpa = (course) => course.grade in GRADE_POINTS;

// 졸업 학점으로 인정되는 과목인지 (P는 되고 F는 안 됨)
export const isEarned = (course) =>
  course.grade === "P" || (countsForGpa(course) && course.grade !== "F");

const sumCredits = (courses) => courses.reduce((sum, c) => sum + c.credit, 0);

export const getEarnedCredits = (courses) => sumCredits(courses.filter(isEarned));

// 총 평점(평점 × 학점의 합)과 평균 평점
export function getGpa(courses) {
  const graded = courses.filter(countsForGpa);
  const credits = sumCredits(graded);
  const points = graded.reduce((sum, c) => sum + GRADE_POINTS[c.grade] * c.credit, 0);
  // 학교 규정: 소수 셋째 자리는 반올림하지 않고 버림 (3.429 → 3.42)
  // 100을 먼저 곱하고 나눠야 소수 오차로 0.01이 깎이지 않음
  const average = credits ? Math.floor((points * 100) / credits) / 100 : null;
  return { credits, points, average };
}

// 영역 이름으로 시작하는 과목의 이수 학점.
// startsWith("교양") → 교양필수와 교양선택이 둘 다 잡혀서 합쳐짐
export const getAreaCredits = (courses, area) =>
  getEarnedCredits(courses.filter((c) => c.area.startsWith(area)));

export const isGeneral = (course) => course.area.startsWith("교양");

// { 중점교양: 3, ... } 모양으로 교양 대영역별 이수 학점을 돌려줌
export function getGeCredits(courses) {
  const general = courses.filter(isGeneral);
  return Object.fromEntries(
    GE_AREAS.map((name) => [name, getEarnedCredits(general.filter((c) => c.geArea === name))]),
  );
}

// 필요 학점이 0이면 0으로 나누지 않고 다 채운 것으로 봄
export const getPercent = (earned, required) =>
  required > 0 ? Math.min(100, (earned / required) * 100) : 100;

// 단일전공이면 전공 필요 학점으로 "단일전공" 칸의 값을 씀
export const getRequired = ({ majorType, required }, area) =>
  area === "주전공" && majorType === "single" ? required.단일전공 : required[area];

// 지금 듣는 중(성적 미정)인 학점
export const getPendingCredits = (courses) => sumCredits(courses.filter((c) => c.grade === ""));

// 졸업까지 최소 몇 학점을 더 들어야 하는지.
// 졸업 전체 학점을 채워도 영역이 비어 있으면 졸업을 못 하니까, 둘 중 더 큰 쪽을 씀.
// 교양도 마찬가지로 전체와 대영역 합계 중 더 큰 쪽을 씀
export function getCreditsToGraduate(courses, settings) {
  const left = (area) => Math.max(0, getRequired(settings, area) - getAreaCredits(courses, area));
  const geCredits = getGeCredits(courses);
  const geLeft = GE_AREAS.reduce(
    (sum, name) => sum + Math.max(0, settings.geRequired[name] - geCredits[name]),
    0,
  );
  const major = left("주전공") + (settings.majorType === "double" ? left("복수전공") : 0);
  const byArea = major + Math.max(left("교양"), geLeft);
  const byTotal = Math.max(0, getRequired(settings, "총학점") - getEarnedCredits(courses));
  return { byArea, byTotal, credits: Math.max(byArea, byTotal) };
}

// 졸업에 필요한 학점을 셋으로 나눔: 채운 것(done), 수강 중(pending), 남은 것(left).
// left는 getCreditsToGraduate와 같은 숫자라서, 넘치게 들은 영역의 학점은 done에 다 안 들어갈 수 있음.
// passed = 수강 중인 과목을 모두 통과했다고 본 과목 목록
export function getGraduationShare(courses, passed, settings) {
  const now = getCreditsToGraduate(courses, settings).credits;
  const left = Math.min(now, getCreditsToGraduate(passed, settings).credits);
  const total = Math.max(getRequired(settings, "총학점"), now);
  return { done: total - now, pending: now - left, left };
}

export const getSemesterLabel = (year, term) =>
  year && term ? `${year}년 ${TERMS[term] ?? term}` : "학기 미정";

// 과목 목록을 학기별로 묶음. 최근 학기가 위, 학기 미정은 맨 아래
export function groupBySemester(courses) {
  const groups = new Map();
  for (const course of courses) {
    const key = course.year && course.term ? `${course.year}-${course.term}` : "";
    if (!groups.has(key)) {
      groups.set(key, { key, label: getSemesterLabel(course.year, course.term), courses: [] });
    }
    groups.get(key).courses.push(course);
  }
  // 빈 글자("")는 어떤 글자보다 작아서, 거꾸로 정렬하면 저절로 맨 뒤로 감
  return [...groups.values()].sort((a, b) => (a.key < b.key ? 1 : -1));
}
