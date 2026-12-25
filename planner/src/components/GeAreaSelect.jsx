import { GE_AREAS } from "../data/constants";

function GeAreaSelect({ value, onChange, label = "교양 대영역" }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">대영역 선택</option>
      {GE_AREAS.map((area) => (
        <option key={area} value={area}>{area}</option>
      ))}
    </select>
  );
}

export default GeAreaSelect;
