import { GE_AREAS } from "../data/constants";
import { getGeCredits, getPendingCredits, isGeneral } from "../lib/calc";
import ProgressRow from "./ProgressRow";

// 교양 대영역별 남은 학점
function GeProgress({ courses, geRequired }) {
  const credits = getGeCredits(courses);
  const unknownCount = courses.filter((c) => isGeneral(c) && !c.geArea).length;

  return (
    <div className="area">
      {/* 필요 학점도 들은 학점도 0이면(내 입학 연도에 없는 영역) 숨김 */}
      {GE_AREAS.filter((name) => geRequired[name] > 0 || credits[name] > 0).map((name) => {
        const list = courses.filter((c) => isGeneral(c) && c.geArea === name);
        return (
          <ProgressRow
            key={name}
            name={name}
            earned={credits[name]}
            pending={getPendingCredits(list)}
            required={geRequired[name]}
            courses={list}
          />
        );
      })}
      {unknownCount > 0 && (
        <p className="hint warn">
          대영역을 안 고른 교양 과목이 {unknownCount}개 있어요. 성적 화면에서 골라 주세요.
        </p>
      )}
    </div>
  );
}

export default GeProgress;
