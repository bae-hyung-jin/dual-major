// 오늘 날짜로 지금 학기를 짐작함: 1~7월이면 1학기, 8월부터는 2학기
export function getNowSemester(now = new Date()) {
  return { year: String(now.getFullYear()), term: now.getMonth() < 7 ? "10" : "20" };
}
