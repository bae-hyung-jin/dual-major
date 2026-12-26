import { getAreaCredits, getEarnedCredits, getPendingCredits, getRequired } from "../lib/calc";
import ProgressRow from "./ProgressRow";

// 졸업 전체 학점과 영역별(주전공, 복수전공, 교양) 남은 학점
function AreaProgress({ courses, settings }) {
  const { majorType } = settings;
  const areas = majorType === "double" ? ["주전공", "복수전공", "교양"] : ["주전공", "교양"];

  const freeCredits = getAreaCredits(courses, "일반선택");
  const noAreaCount = courses.filter((c) => !c.area).length;
  // 단수전공으로 바꿨는데 복수전공 과목이 남아 있으면 어디에도 안 보이니까 알려 줌
  const hiddenCredits = majorType === "single" ? getAreaCredits(courses, "복수전공") : 0;

  return (
    <div className="area">
      <ProgressRow
        name="졸업 전체"
        earned={getEarnedCredits(courses)}
        pending={getPendingCredits(courses)}
        required={getRequired(settings, "총학점")}
      />
      {areas.map((name) => {
        const list = courses.filter((c) => c.area.startsWith(name));
        return (
          <ProgressRow
            key={name}
            name={name}
            earned={getAreaCredits(courses, name)}
            pending={getPendingCredits(list)}
            required={getRequired(settings, name)}
            courses={list}
          />
        );
      })}
      {freeCredits > 0 && <p className="hint">일반선택 {freeCredits}학점은 졸업 전체에만 들어가요.</p>}
      {hiddenCredits > 0 && (
        <p className="hint">복수전공으로 표시된 {hiddenCredits}학점은 졸업 전체에만 들어가요.</p>
      )}
      {noAreaCount > 0 && (
        <p className="hint warn">
          영역을 안 고른 과목이 {noAreaCount}개 있어요. 성적 화면에서 골라 주세요.
        </p>
      )}
    </div>
  );
}

export default AreaProgress;
