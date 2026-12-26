import { GRADUATION_GPA } from "../data/constants";
import { getGpa } from "../lib/calc";
import { getExtraRows } from "../lib/extra";
import AreaProgress from "./AreaProgress";
import ExtraPanel from "./ExtraPanel";
import GeneralLeft from "./GeneralLeft";
import GeProgress from "./GeProgress";
import GraduationPlan from "./GraduationPlan";

const formatGpa = (courses) => getGpa(courses).average?.toFixed(2) ?? "-";

// 메인: 할 일 두 가지(내 학과, 내 성적)가 남았으면 그것부터, 하나라도 넣었으면 졸업까지 남은 학점을 한 화면에 모아 보여 줌
function HomePage({
  courses, settings, hasCurriculum, extra, setExtra, received, receiveCount, onImportDone, view, setView, onMove,
}) {
  const { guide, geRequired } = settings;
  const isDouble = settings.majorType === "double";
  const hasCourses = courses.length > 0;
  const { average } = getGpa(courses);
  const byArea = (area) => courses.filter((c) => c.area === area);
  const majorText = guide && `${guide.year}년 입학, ${guide.major}${isDouble && guide.second ? ` + ${guide.second}` : ""}`;

  // 비교과: 학과와 성적이 없어도, 가져왔거나 넣은 것이 있으면 보여 줌
  const extraSection = (
    <>
      <h2 className="section-title" id="extra">비교과와 CUKI 마일리지</h2>
      <ExtraPanel
        key={receiveCount} // 북마크로 새로 받으면 처음부터 다시 그림
        extra={extra}
        setExtra={setExtra}
        received={received}
        onImportDone={onImportDone}
      />
    </>
  );
  const hasExtra = received !== undefined || getExtraRows(extra).some((row) => row.done > 0);

  return (
    <>
      {guide && hasCourses ? (
        <div className="notice undo plain">
          <span>{isDouble ? "복수전공" : "단수전공"}, {majorText}</span>
          <button type="button" className="sub-btn" onClick={() => onMove("settings")}>바꾸기</button>
        </div>
      ) : (
        <section>
          <h2 className="section-title">{guide || hasCourses ? "하나만 더 넣으면 돼요" : "두 가지만 넣으면 돼요"}</h2>
          <p>졸업까지 남은 학점이 영역별로 나와요.</p>
          <ol className="sim-list steps">
            <li>
              <div>
                <strong>1. 내 학과 고르기</strong>
                <span>{majorText || "입학 연도와 학과만 고르면 돼요."}</span>
              </div>
              <button type="button" className={guide ? "sub-btn" : "main-btn"} onClick={() => onMove("settings")}>
                {guide ? "바꾸기" : "학과 고르기"}
              </button>
            </li>
            <li>
              <div>
                <strong>2. 내 성적 넣기</strong>
                <span>
                  {hasCourses ? `${courses.length}과목이 들어 있어요.` : "학교 포털에서 한 번에 가져오거나 직접 넣을 수 있어요."}
                </span>
              </div>
              <button type="button" className={hasCourses ? "sub-btn" : "main-btn"} onClick={() => onMove("grades")}>
                {hasCourses ? "더 넣기" : "성적 넣기"}
              </button>
            </li>
          </ol>
        </section>
      )}

      {!guide && !hasCourses && hasExtra && extraSection}
      {(guide || hasCourses) && (
        <>
          <GraduationPlan courses={courses} settings={settings} />
          <h2 className="section-title" id="areas">영역별 남은 학점</h2>
          {hasCourses && <p className="hint">영역에 마우스를 올리거나 누르면 들은 과목이 보여요.</p>}
          <AreaProgress courses={courses} settings={settings} />
          {/* 2017년 이전 입학자처럼 대영역이 없으면(모두 0) 안 보여 줌 */}
          {Object.values(geRequired).some((credit) => credit > 0) && (
            <>
              <h2 className="section-title" id="ge-areas">교양 대영역</h2>
              <GeProgress courses={courses} geRequired={geRequired} />
              {guide?.general && (
                <GeneralLeft
                  list={guide.general}
                  courses={courses}
                  geRequired={geRequired}
                  view={view}
                  setView={setView}
                />
              )}
            </>
          )}
          {extraSection}
          {hasCourses && (
            <>
              <h2 className="section-title" id="gpa">평균 평점</h2>
              <dl className="gpa">
                <div>
                  <dt>전체</dt>
                  <dd>{formatGpa(courses)}</dd>
                </div>
                <div>
                  <dt>주전공</dt>
                  <dd>{formatGpa(byArea("주전공"))}</dd>
                </div>
                {isDouble && (
                  <div>
                    <dt>복수전공</dt>
                    <dd>{formatGpa(byArea("복수전공"))}</dd>
                  </div>
                )}
              </dl>
              {average !== null && average < GRADUATION_GPA && (
                <p className="hint warn">
                  졸업하려면 전체 평균 평점이 {GRADUATION_GPA.toFixed(2)} 이상이어야 해요. 지금은 {average.toFixed(2)}예요.
                </p>
              )}
              <h2 className="section-title">더 해 보기</h2>
              <ul className="sim-list">
                <li>
                  <div>
                    <strong>어떤 전공 과목이 남았는지</strong>
                    <span>학과의 교과과정표와 내 성적을 비교해요.</span>
                  </div>
                  <button type="button" className="sub-btn" onClick={() => onMove("curriculum")}>
                    {hasCurriculum ? "남은 과목 보기" : "교과과정표 넣기"}
                  </button>
                </li>
                <li>
                  <div>
                    <strong>이번 학기를 잘 보면 평점이 얼마가 되는지</strong>
                    <span>예상 성적과 재수강, 목표 평점을 넣어 봐요.</span>
                  </div>
                  <button type="button" className="sub-btn" onClick={() => onMove("simulator")}>시뮬레이터 열기</button>
                </li>
              </ul>
            </>
          )}
          <p className="hint">학점 말고도 졸업논문(대체 포함) 심사와 졸업인증제가 있으니 학과에서 확인해 주세요.</p>
        </>
      )}
    </>
  );
}

export default HomePage;
