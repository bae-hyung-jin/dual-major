import { AREAS } from "../data/constants";

// 영역 고르기. 단수전공이면 복수전공을 숨기되, 이미 복수전공으로 저장된 과목은 그대로 보여 줌
function AreaSelect({ value, onChange, majorType, label = "영역" }) {
  const areas = AREAS.filter((a) => a !== "복수전공" || majorType === "double" || value === a);

  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">영역 선택</option>
      {areas.map((area) => (
        <option key={area} value={area}>{area}</option>
      ))}
    </select>
  );
}

export default AreaSelect;
