import { TERMS } from "../data/constants";
import { getAreaCredits, getRequired } from "../lib/calc";
import { KINDS } from "../lib/curriculum";

const sumCredits = (items) => items.reduce((sum, item) => sum + item.credit, 0);

// 교과과정표 분석: 남은 전공 학점이 전공필수와 전공선택으로 몇 학점씩인지, 남은 필수가 열리는 학기.
// 영역별 막대는 메인에 있어서 여기서는 되풀이하지 않음
function CurriculumSummary({ items, courses, settings }) {
  const mustLeft = items.filter((i) => i.kind.endsWith("필") && i.status !== "이수");
  // 표에 들어 있는 영역만 보여 줌
  const areas = ["주전공", "복수전공"].filter(
    (area) => items.some((i) => KINDS[i.kind] === area) && (area === "주전공" || settings.majorType === "double"),
  );
  const terms = ["10", "20"]
    .map((term) => [term, mustLeft.filter((i) => i.term === term)])
    .filter(([, list]) => list.length > 0);

  const describe = (area) => {
    const left = Math.max(0, getRequired(settings, area) - getAreaCredits(courses, area));
    const must = sumCredits(mustLeft.filter((i) => KINDS[i.kind] === area));
    const open = sumCredits(items.filter((i) => KINDS[i.kind] === area && i.status !== "이수"));
    if (must > left) {
      return `${left}학점 남았지만 남은 전공필수가 ${must}학점이라, 필요 학점보다 ${must - left}학점 더 듣게 돼요.`;
    }
    if (left === 0) return "필요한 학점을 다 채웠어요.";
    return (
      `${left}학점 남았어요. 전공필수 ${must}학점과 전공선택 ${left - must}학점이에요.` +
      (open < left ? ` 이 표에는 아직 안 들은 과목이 ${open}학점뿐이에요.` : "")
    );
  };

  return (
    <>
      <h2 className="section-title" id="major-left">남은 전공</h2>
      <ul className="plain-list">
        {areas.map((area) => (
          <li key={area}>
            <strong>{area}:</strong> {describe(area)}
          </li>
        ))}
        {terms.map(([term, list]) => (
          <li key={term}>
            <strong>{TERMS[term]}에 열리는 필수:</strong>{" "}
            {list.map((i) => `${i.name}(${i.grade}학년${i.status === "수강 중" ? ", 수강 중" : ""})`).join(", ")}
          </li>
        ))}
      </ul>
      {mustLeft.length === 0 && items.some((i) => i.kind.endsWith("필")) && (
        <p className="hint">표에 있는 필수 과목을 모두 들었어요.</p>
      )}
    </>
  );
}

export default CurriculumSummary;
