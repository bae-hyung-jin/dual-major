import { isGeneral } from "../lib/calc";
import { suggestGeArea } from "../lib/course";
import AreaSelect from "./AreaSelect";
import GeAreaSelect from "./GeAreaSelect";

const SHOWN = 5;

// 영역(교양은 대영역까지)을 안 고른 과목만 모아서, 긴 성적표를 뒤지지 않고 여기서 바로 고르게 함.
// 다 고른 과목은 목록에서 저절로 빠지고 다음 과목이 올라옴
function AreaFix({ courses, settings, onUpdate }) {
  // 2017년 이전 입학자처럼 대영역이 없으면 대영역은 안 물어봄
  const hasGeAreas = Object.values(settings.geRequired).some((credit) => credit > 0);
  const missing = courses.filter((c) => !c.area || (hasGeAreas && isGeneral(c) && !c.geArea));
  if (missing.length === 0) return null;

  return (
    <section className="notice" aria-label="영역 고르기">
      <p><strong>영역을 안 고른 과목이 {missing.length}개 있어요.</strong> 여기서 고르면 남은 학점에 바로 들어가요.</p>
      <ul className="sim-list">
        {missing.slice(0, SHOWN).map((c) => (
          <li key={c.id}>
            <div>
              <strong>{c.name}</strong>
              <span>{c.credit}학점</span>
            </div>
            <div className="button-row">
              <AreaSelect
                label={`${c.name} 영역 고르기`}
                value={c.area}
                majorType={settings.majorType}
                onChange={(area) => onUpdate({ ...c, area, geArea: suggestGeArea(c.name, area) })}
              />
              {isGeneral(c) && (
                <GeAreaSelect
                  label={`${c.name} 교양 대영역 고르기`}
                  value={c.geArea}
                  onChange={(geArea) => onUpdate({ ...c, geArea })}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      {missing.length > SHOWN && <p>고르면 나머지 {missing.length - SHOWN}과목이 이어서 나와요.</p>}
    </section>
  );
}

export default AreaFix;
