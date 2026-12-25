import { TERMS } from "../data/constants";
import { getAreaCredits, getPendingCredits, getRequired } from "../lib/calc";
import { KINDS } from "../lib/curriculum";
import ProgressRow from "./ProgressRow";

const sumCredits = (items) => items.reduce((sum, item) => sum + item.credit, 0);

// 교과과정표 분석: 영역마다 남은 학점과 그중 필수, 남은 필수 과목이 열리는 학기
function CurriculumSummary({ items, courses, settings }) {
  const mustLeft = items.filter((i) => i.kind.endsWith("필") && i.status !== "이수");
  // 표에 들어 있는 영역만 보여 줌. 교양은 졸업 요건 화면에서 대영역까지 따로 나와서 뺌
  const areas = ["주전공", "복수전공"].filter(
    (area) => items.some((i) => KINDS[i.kind] === area) && (area === "주전공" || settings.majorType === "double"),
  );

  return (
    <>
      {areas.length > 0 && (
        <div className="area">
          {areas.map((area) => {
            const required = getRequired(settings, area);
            const earned = getAreaCredits(courses, area);
            const left = Math.max(0, required - earned);
            const must = sumCredits(mustLeft.filter((i) => KINDS[i.kind] === area));
            const open = sumCredits(items.filter((i) => KINDS[i.kind] === area && i.status !== "이수"));
            return (
              <div key={area}>
                <ProgressRow
                  name={area}
                  earned={earned}
                  pending={getPendingCredits(courses.filter((c) => c.area === area))}
                  required={required}
                />
                {must > left && (
                  <p className="hint">남은 전공필수가 {must}학점이라, 필요 학점보다 {must - left}학점 더 듣게 돼요.</p>
                )}
                {must <= left && left > 0 && (
                  <p className="hint">
                    남은 {left}학점은 전공필수 {must}학점과 전공선택 {left - must}학점이에요.
                    {open < left && ` 이 표에는 아직 안 들은 과목이 ${open}학점뿐이에요.`}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      {mustLeft.length > 0 ? (
        <>
          <h3 className="list-title">남은 필수 과목</h3>
          <ul className="plain-list">
            {["10", "20"]
              .map((term) => [term, mustLeft.filter((i) => i.term === term)])
              .filter(([, list]) => list.length > 0)
              .map(([term, list]) => (
                <li key={term}>
                  <strong>{TERMS[term]}에 열려요:</strong>{" "}
                  {list.map((i) => `${i.name}(${i.grade}학년${i.status === "수강 중" ? ", 수강 중" : ""})`).join(", ")}
                </li>
              ))}
          </ul>
        </>
      ) : (
        items.some((i) => i.kind.endsWith("필")) && <p className="hint">표에 있는 필수 과목을 모두 들었어요.</p>
      )}
    </>
  );
}

export default CurriculumSummary;
