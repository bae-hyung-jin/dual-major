import { GE_AREAS } from "../data/constants";
import NumberField from "./NumberField";

// 필요 학점 직접 고치기. 바꾸는 즉시 저장되고 졸업 요건 화면의 막대에 반영됨
function SettingsForm({ settings, setSettings }) {
  const { majorType, required, geRequired } = settings;

  // [저장 이름, 화면 이름]. 단수전공이면 주전공 칸에 "단일전공" 값을 보여 줌
  const fields = [
    ["총학점", "졸업 전체"],
    ...(majorType === "double"
      ? [["주전공", "주전공"], ["복수전공", "복수전공"]]
      : [["단일전공", "주전공"]]),
    ["교양", "교양"],
  ];

  const setRequired = (name, value) =>
    setSettings({ ...settings, required: { ...required, [name]: value } });
  const setGeRequired = (name, value) =>
    setSettings({ ...settings, geRequired: { ...geRequired, [name]: value } });

  const geSum = GE_AREAS.reduce((sum, name) => sum + geRequired[name], 0);

  return (
    <div className="settings">
      <fieldset>
        <legend>영역별 필요 학점</legend>
        <div className="field-grid">
          {fields.map(([name, label]) => (
            <NumberField
              key={name}
              label={label}
              value={required[name]}
              onChange={(value) => setRequired(name, value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>교양 대영역별 필요 학점</legend>
        <div className="field-grid">
          {GE_AREAS.map((name) => (
            <NumberField
              key={name}
              label={name}
              value={geRequired[name]}
              onChange={(value) => setGeRequired(name, value)}
            />
          ))}
        </div>
        {/* 2017년 이전 입학자처럼 대영역이 없으면(모두 0) 비교하지 않음 */}
        {geSum > 0 && geSum !== required.교양 && (
          <p className="hint warn">
            대영역 합계가 {geSum}학점이라 교양 필요 학점 {required.교양}학점과 달라요.
          </p>
        )}
      </fieldset>

      <p className="hint">
        학과에서 다르게 안내받았다면 여기서 숫자를 고쳐 주세요.
      </p>
    </div>
  );
}

export default SettingsForm;
