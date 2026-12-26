import { TERMS } from "../data/constants";
import { getAreaCredits, getPendingCredits, getRequired } from "../lib/calc";
import { isLeft, isMust, KINDS } from "../lib/curriculum";

const sumCredits = (items) => items.reduce((sum, item) => sum + item.credit, 0);

// 교과과정표 분석: 남은 전공 학점이 필수와 선택으로 몇 학점씩인지, 남은 필수가 열리는 학기.
// 메인과 숫자가 같게, 수강 중인 과목은 들었다고 보고 셈
function CurriculumSummary({ items, courses, settings }) {
  const open = items.filter(isLeft);
  const mustLeft = open.filter(isMust);
  // 표에 들어 있는 영역만 보여 줌
  const areas = ["주전공", "복수전공"].filter(
    (area) => items.some((i) => KINDS[i.kind] === area) && (area === "주전공" || settings.majorType === "double"),
  );
  const terms = ["10", "20"]
    .map((term) => [term, mustLeft.filter((i) => i.term === term)])
    .filter(([, list]) => list.length > 0);
  const hasPending = areas.some((area) => getPendingCredits(courses.filter((c) => c.area === area)) > 0);

  const getLeft = (area) =>
    Math.max(
      0,
      getRequired(settings, area) - getAreaCredits(courses, area) - getPendingCredits(courses.filter((c) => c.area === area)),
    );

  const describe = (area) => {
    const left = getLeft(area);
    const must = sumCredits(mustLeft.filter((i) => KINDS[i.kind] === area));
    const all = sumCredits(open.filter((i) => KINDS[i.kind] === area));
    if (must > left) return `남은 전공필수가 ${must}학점이라, 필요 학점보다 ${must - left}학점 더 듣게 돼요.`;
    if (left === 0) return "남은 전공필수도 없어요.";
    return (
      `전공필수 ${must}학점, 전공선택 ${left - must}학점` +
      (all < left ? `. 이 표에는 아직 안 들은 과목이 ${all}학점뿐이에요.` : "")
    );
  };

  return (
    <>
      <h2 className="section-title" id="major-left">남은 전공</h2>
      <div className="tiles">
        {areas.map((area) => (
          <div key={area} className="area-row tile">
            <div className="area-text">
              <strong>{area}</strong>
              <span className={getLeft(area) > 0 ? "left" : "left done"}>
                {getLeft(area) > 0 ? `${getLeft(area)}학점 남음` : "다 채웠어요"}
              </span>
            </div>
            <p className="area-sub">{describe(area)}</p>
          </div>
        ))}
      </div>
      {hasPending && <p className="hint">수강 중인 과목은 들었다고 보고 뺐어요.</p>}
      {terms.length > 0 && (
        <ul className="plain-list">
          {terms.map(([term, list]) => (
            <li key={term}>
              <strong>{TERMS[term]}에 열리는 필수:</strong> {list.map((i) => `${i.name}(${i.grade}학년)`).join(", ")}
            </li>
          ))}
        </ul>
      )}
      {mustLeft.length === 0 && items.some(isMust) && (
        <p className="hint">남은 필수 과목이 없어요.</p>
      )}
    </>
  );
}

export default CurriculumSummary;
