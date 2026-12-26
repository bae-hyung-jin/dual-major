import { getPercent } from "../lib/calc";
import { getExtraRows } from "../lib/extra";
import NumberField from "./NumberField";

// 비교과 영역과 CUKI 마일리지: 지금까지 한 만큼을 넣으면 남은 만큼을 보여 줌
function ExtraPanel({ extra, setExtra }) {
  const rows = getExtraRows(extra);
  const change = (name, part) => setExtra({ ...extra, [name]: { ...extra[name], ...part } });

  return (
    <>
      <div className="area">
        {rows.map(({ name, unit, required, done, left }) => (
          <div key={name} className="area-row">
            <div className="area-text">
              <strong>{name}</strong>
              <span>
                {done} / {required} ({left > 0 ? `${left}${unit} 남음` : "다 채웠어요"})
              </span>
            </div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${getPercent(done, required)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <details className="import">
        <summary>한 만큼 넣기</summary>
        <div className="settings">
          <fieldset>
            <legend>지금까지 한 만큼</legend>
            <div className="field-grid">
              {rows.map(({ name, unit, done }) => (
                <NumberField key={name} label={`${name} (${unit})`} value={done} onChange={(value) => change(name, { done: value })} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>졸업 기준</legend>
            <div className="field-grid">
              {rows.map(({ name, unit, required }) => (
                <NumberField key={name} label={`${name} 기준 (${unit})`} value={required} onChange={(value) => change(name, { required: value })} />
              ))}
            </div>
          </fieldset>
          <p className="hint">기준은 입학 연도나 학과에 따라 다를 수 있어요. 학교에서 확인하고, 다르면 여기서 고쳐 주세요.</p>
        </div>
      </details>
    </>
  );
}

export default ExtraPanel;
