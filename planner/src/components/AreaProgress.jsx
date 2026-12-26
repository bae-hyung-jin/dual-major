import { getAreaCredits, getEarnedCredits, getPendingCredits, getRequired } from "../lib/calc";
import ProgressRow from "./ProgressRow";

// 졸업 전체 막대와, 영역별(주전공, 복수전공, 교양) 남은 학점 네모
function AreaProgress({ courses, settings, onMove }) {
  const { majorType } = settings;
  const areas = majorType === "double" ? ["주전공", "복수전공", "교양"] : ["주전공", "교양"];

  const freeCredits = getAreaCredits(courses, "일반선택");
  const noAreaCount = courses.filter((c) => !c.area).length;
  // 단수전공으로 바꿨는데 복수전공 과목이 남아 있으면 어디에도 안 보이니까 알려 줌
  const hiddenCredits = majorType === "single" ? getAreaCredits(courses, "복수전공") : 0;

  return (
    <>
      <div className="tiles">
        {areas.map((name) => {
          const list = courses.filter((c) => c.area.startsWith(name));
          return (
            <ProgressRow
              key={name}
              tile
              name={name}
              earned={getAreaCredits(courses, name)}
              pending={getPendingCredits(list)}
              required={getRequired(settings, name)}
              courses={list}
            />
          );
        })}
      </div>
      <ProgressRow
        name="졸업 전체"
        earned={getEarnedCredits(courses)}
        pending={getPendingCredits(courses)}
        required={getRequired(settings, "총학점")}
      />
      {freeCredits > 0 && <p className="hint">일반선택 {freeCredits}학점은 졸업 전체에만 들어가요.</p>}
      {hiddenCredits > 0 && (
        <p className="hint">복수전공으로 표시된 {hiddenCredits}학점은 졸업 전체에만 들어가요.</p>
      )}
      {noAreaCount > 0 && (
        <div className="notice undo">
          <span>영역을 안 고른 과목이 {noAreaCount}개 있어요. 골라야 영역별 학점이 맞아요.</span>
          <button type="button" className="sub-btn" onClick={() => onMove("grades")}>지금 고르기</button>
        </div>
      )}
    </>
  );
}

export default AreaProgress;
