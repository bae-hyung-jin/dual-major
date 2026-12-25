import { getGpa } from "../lib/calc";
import AreaProgress from "./AreaProgress";
import GpaSummary from "./GpaSummary";
import GraduationPlan from "./GraduationPlan";

const formatGpa = (courses) => getGpa(courses).average?.toFixed(2) ?? "-";

// 메인: 처음이면 할 일 두 가지, 성적이 있으면 지금까지의 학점과 졸업까지 남은 학점
function HomePage({ courses, settings, onMove }) {
  if (courses.length === 0) {
    return (
      <section>
        <h2 className="section-title">두 가지만 넣으면 돼요</h2>
        <p>졸업까지 남은 학점이 영역별로 나와요.</p>
        <ol className="sim-list">
          <li>
            <div>
              <strong>1. 내 학과 고르기</strong>
              <span>{settings.guide ? `${settings.guide.year}년 입학, ${settings.guide.major}` : "입학 연도와 학과만 고르면 돼요."}</span>
            </div>
            <button type="button" className={settings.guide ? "sub-btn" : "main-btn"} onClick={() => onMove("settings")}>
              {settings.guide ? "바꾸기" : "학과 고르기"}
            </button>
          </li>
          <li>
            <div>
              <strong>2. 내 성적 넣기</strong>
              <span>학교 포털에서 한 번에 가져오거나 직접 넣을 수 있어요.</span>
            </div>
            <button type="button" className="main-btn" onClick={() => onMove("grades")}>성적 넣기</button>
          </li>
        </ol>
      </section>
    );
  }

  const isDouble = settings.majorType === "double";
  const byArea = (area) => courses.filter((c) => c.area === area);

  return (
    <>
      <GpaSummary courses={courses} />
      <p className="center hint">
        전공 평점: 주전공 {formatGpa(byArea("주전공"))}
        {isDouble && `, 복수전공 ${formatGpa(byArea("복수전공"))}`}
      </p>
      <h2 className="section-title">졸업까지 남은 학점</h2>
      <AreaProgress courses={courses} settings={settings} />
      {!settings.guide && (
        <div className="notice undo">
          <span>내 학과를 고르면 졸업에 필요한 학점이 학과에 맞게 채워져요.</span>
          <button type="button" className="sub-btn" onClick={() => onMove("settings")}>학과 고르기</button>
        </div>
      )}
      <h2 className="section-title">졸업 계획</h2>
      <GraduationPlan courses={courses} settings={settings} />
    </>
  );
}

export default HomePage;
