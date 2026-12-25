import { GRADUATION_GPA } from "../data/constants";
import { getGpa } from "../lib/calc";
import AreaProgress from "./AreaProgress";
import GeneralLeft from "./GeneralLeft";
import GeProgress from "./GeProgress";

// 영역별로 얼마나 들었는지. 전공 유형과 학과는 설정 화면에서 바꿈
function RequirementsPage({ courses, settings, onMove }) {
  const { guide } = settings;
  const isDouble = settings.majorType === "double";
  const { average } = getGpa(courses);

  return (
    <>
      <div className="notice undo plain">
        <span>
          {isDouble ? "복수전공" : "단수전공"}
          {guide && `, ${guide.year}년 입학, ${guide.major}`}
          {guide && isDouble && guide.second && ` + ${guide.second}`}
          {!guide && ", 학과를 고르면 졸업에 필요한 학점이 학과에 맞게 채워져요."}
        </span>
        <button type="button" className="sub-btn" onClick={() => onMove("settings")}>설정에서 바꾸기</button>
      </div>
      <h2 className="section-title">영역별 학점</h2>
      <AreaProgress courses={courses} settings={settings} />
      {Object.values(settings.geRequired).some((credit) => credit > 0) && (
        <>
          <h2 className="section-title">교양 대영역</h2>
          <GeProgress courses={courses} geRequired={settings.geRequired} />
          {guide?.general && (
            <GeneralLeft list={guide.general} courses={courses} geRequired={settings.geRequired} />
          )}
        </>
      )}
      {average !== null && average < GRADUATION_GPA && (
        <p className="hint warn">
          졸업하려면 전체 평균 평점이 {GRADUATION_GPA.toFixed(2)} 이상이어야 해요. 지금은 {average.toFixed(2)}예요.
        </p>
      )}
      <p className="hint">학점 말고도 졸업논문(대체 포함) 심사와 졸업인증제가 있으니 학과에서 확인해 주세요.</p>
    </>
  );
}

export default RequirementsPage;
