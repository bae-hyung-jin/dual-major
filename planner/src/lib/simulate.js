// 시뮬레이터 계산. 진짜 과목 목록은 바꾸지 않고, 예상 성적을 넣은 복사본으로 계산함.
// sim = { expected: {과목id: 예상 성적}, retakes: {과목id: 재수강 예상 성적}, extra: [가상 과목] }
import { RETAKE_GRADES } from "../data/constants.js";
import { normalizeGrade } from "./calc.js";
import { findOldRetakes, findRetakable, makeCourse } from "./course.js";

export const EMPTY_SIM = { expected: {}, retakes: {}, extra: [], target: "4.0", remaining: "" };

// 저장소나 파일에서 읽은 값을 안전한 모양으로 맞춤
export function normalizeSim(raw) {
  const pickGrades = (saved, allowed) =>
    Object.fromEntries(
      Object.entries(saved ?? {}).filter(([, grade]) => normalizeGrade(grade) && (!allowed || allowed.includes(grade))),
    );
  return {
    expected: pickGrades(raw?.expected),
    retakes: pickGrades(raw?.retakes, RETAKE_GRADES),
    extra: Array.isArray(raw?.extra) ? raw.extra.map(makeCourse).filter(Boolean) : [],
    target: String(raw?.target ?? EMPTY_SIM.target),
    remaining: String(raw?.remaining ?? ""),
  };
}

// 이번 학기에 예상 성적을 넣은 과목들과, 전부 반영한 전체 목록을 돌려줌
export function simulate(courses, sim) {
  const expected = courses
    .filter((c) => c.grade === "" && sim.expected[c.id])
    .map((c) => ({ ...c, grade: sim.expected[c.id] }));
  const retakes = findRetakable(courses)
    .filter((c) => sim.retakes[c.id])
    .map((c) => ({ ...c, id: `retake-${c.id}`, grade: sim.retakes[c.id] }));
  const extra = sim.extra.filter((c) => c.grade !== "");

  const semester = [...expected, ...extra, ...retakes];
  const expectedIds = new Set(expected.map((c) => c.id));
  const retakeIds = new Set(retakes.map((c) => c.id));
  const total = [
    // 재수강하면 예전 성적은 R이 되어 평점과 이수 학점에서 빠짐
    ...courses
      .filter((c) => !expectedIds.has(c.id))
      .map((c) => (retakeIds.has(`retake-${c.id}`) ? { ...c, grade: "R" } : c)),
    ...semester,
  ];

  // 이번 학기에 듣는 과목이 예전 과목의 재수강이면, 그 예전 성적도 R로 봄
  const already = new Set(findOldRetakes(courses).map((c) => c.id));
  const newlyOld = new Set(findOldRetakes(total).map((c) => c.id).filter((id) => !already.has(id)));
  return { semester, total: total.map((c) => (newlyOld.has(c.id) ? { ...c, grade: "R" } : c)) };
}

// 목표 평점이 되려면 남은 학점에서 평균 몇 점을 받아야 하는지.
// (지금 점수 + 남은 학점 × 필요 평균) ÷ 전체 학점 = 목표 → 필요 평균에 대해 푼 식
export function getNeededAverage({ points, credits }, remaining, target) {
  if (!(remaining > 0) || !(target > 0) || target > 4.5) return null;
  const exact = (Math.round(target * 100) * (credits + remaining) - points * 100) / remaining;
  // 모자라면 안 되니까 소수 둘째 자리에서 올림. 1e-9는 컴퓨터 소수 오차로 잘못 올라가는 걸 막음
  return Math.max(0, Math.ceil(exact - 1e-9) / 100);
}

// 상대평가에서 A(A+ 포함)를 받을 수 있는 최대 인원. 비율은 "이하"라서 소수점은 버림
export function getMaxACount(people, percent) {
  if (!(people > 0) || !(percent >= 0) || percent > 100) return null;
  return Math.floor((Math.floor(people) * percent) / 100 + 1e-9);
}
