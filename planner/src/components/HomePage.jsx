import { GRADUATION_GPA } from "../data/constants";
import { getGpa } from "../lib/calc";
import { getExtraRows } from "../lib/extra";
import ExamplePlan from "./ExamplePlan";
import ExtraPanel from "./ExtraPanel";
import GeneralLeft from "./GeneralLeft";
import GeProgress from "./GeProgress";
import GraduationPlan from "./GraduationPlan";

const formatGpa = (courses) => getGpa(courses).average?.toFixed(2) ?? "-";

// 메인: 아무것도 안 넣었으면 예시를, 하나라도 넣었으면 졸업까지 남은 학점을 한 화면에 모아 보여 줌. 할 일은 위의 진행 단계 막대가 알려 줌
function HomePage({
  courses, settings, hasCurriculum, extra, setExtra, received, receiveCount, onImportDone, view, setView, onMove,
}) {
  const { guide, geRequired } = settings;
  const isDouble = settings.majorType === "double";
  const hasCourses = courses.length > 0;
  const { average } = getGpa(courses);
  const byArea = (area) => courses.filter((c) => c.area === area);
  const majorText = guide && `${guide.year}년 입학, ${guide.major}${isDouble && guide.second ? ` + ${guide.second}` : ""}`;
  // 2017년 이전 입학자처럼 대영역이 없으면(모두 0) 안 보여 줌
  const hasGeAreas = Object.values(geRequired).some((credit) => credit > 0);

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
      {guide && (
        <div className="my-major">
          <span>{isDouble ? "복수전공" : "단수전공"}, {majorText}</span>
          <button type="button" className="sub-btn" onClick={() => onMove("settings")}>바꾸기</button>
        </div>
      )}

      {!guide && !hasCourses && <ExamplePlan />}
      {!guide && !hasCourses && hasExtra && extraSection}
      {(guide || hasCourses) && (
        <>
          <GraduationPlan courses={courses} settings={settings} onMove={onMove} />
          {hasCourses && (
            <>
              <h2 className="section-title" id="gpa">평균 평점</h2>
              <dl className="gpa panel">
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
            </>
          )}
          {/* PC에서는 교양과 비교과를 나란히 */}
          <div className={hasGeAreas ? "side-by-side" : ""}>
            {hasGeAreas && (
              <div>
                <h2 className="section-title" id="ge-areas">교양 대영역</h2>
                <GeProgress courses={courses} geRequired={geRequired} onMove={onMove} />
              </div>
            )}
            <div>{extraSection}</div>
          </div>
          {hasGeAreas && guide?.general && (
            <GeneralLeft
              list={guide.general}
              courses={courses}
              geRequired={geRequired}
              view={view}
              setView={setView}
            />
          )}
          {hasCourses && (
            <>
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
