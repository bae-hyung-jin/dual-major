// 학교 「강의시간표」 안내서 PDF의 주소와, 학기마다 다시 확인했는지 기록.
// 기록(settings.guide) = { from: "app"(앱에 든 데이터) | "pdf"(직접 넣은 파일), semester: 확인한 안내서의 학기("20262"),
//   year: 입학 연도, major, second: 학과 이름, general: 교양필수 과목 목록 }
import { getSemesterLabel } from "./calc.js";
import { cleanGeneral } from "./general.js";

// 학기 숫자는 학교 주소와 똑같이 씀: 20262 → 20271 → 20272
const getLabel = (semester) => getSemesterLabel(semester.slice(0, 4), `${semester[4]}0`);

export const getGuideUrl = (semester) => `https://www.seowon.ac.kr/sites/seowon/file/cg/${semester}/courseguide.pdf`;

const toGuide = (semester) => ({
  semester,
  label: getLabel(semester),
  url: getGuideUrl(semester),
});

// 지금 나와 있을 안내서의 학기. 1학기 것은 2월에(2026년 1학기 파일이 2월 2일에 만들어짐),
// 2학기 것은 8월에 나온 것으로 봄. 1월은 아직 지난해 2학기
export function getGuideSemester(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  if (month === 1) return `${year - 1}2`;
  return `${year}${month < 8 ? 1 : 2}`;
}

const getPrevious = (semester) =>
  semester[4] === "2" ? `${semester.slice(0, 4)}1` : `${Number(semester.slice(0, 4)) - 1}2`;

// 이번 학기와 지난 학기 안내서. 새 안내서가 아직 안 올라왔을 수 있어서 둘 다 보여 줌
export function getGuides(now) {
  const semester = getGuideSemester(now);
  return [toGuide(semester), toGuide(getPrevious(semester))];
}

// 다시 확인할 안내서. 앱에 더 새로운 데이터가 들어왔으면 그것을(PDF가 필요 없음),
// 아니면 PDF를 직접 넣었던 사람에게만 새 학기 PDF를 알려 줌. 확인할 게 없으면 null
export function getGuideToCheck(record, appSemester, now) {
  if (!record) return null;
  if (record.semester < appSemester) return { ...toGuide(appSemester), inApp: true };
  const guide = toGuide(getGuideSemester(now));
  return record.from === "pdf" && record.semester < guide.semester ? { ...guide, inApp: false } : null;
}

// 저장소에서 읽은 기록을 안전한 모양으로 맞춤
export function cleanGuide(saved) {
  if (!/^20\d\d[12]$/.test(saved?.semester) || !/^20\d\d$/.test(saved.year) || typeof saved.major !== "string") return null;
  return {
    from: saved.from === "app" ? "app" : "pdf",
    semester: saved.semester,
    year: saved.year,
    major: saved.major,
    second: typeof saved.second === "string" ? saved.second : "",
    general: cleanGeneral(saved.general), // 2017년 이전 입학자는 표가 없어서 null
  };
}

export { getLabel as getGuideLabel };
