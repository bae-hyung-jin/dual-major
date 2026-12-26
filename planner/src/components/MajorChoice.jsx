import { getMajors } from "../lib/curriculum";

// 넣으려는 표가 주전공 것인지 복수전공 것인지 고르기.
// 설정에 두 학과가 있으면 학과 이름으로 고르고, 한 학과뿐이면 물을 것이 없음
function MajorChoice({ settings, isDouble, onChange }) {
  const majors = getMajors(settings);
  if (majors.length === 1) return null;
  if (majors.length === 0) {
    return (
      <label className="check">
        <input type="checkbox" checked={isDouble} onChange={(e) => onChange(e.target.checked)} />
        복수전공 학과의 표예요
      </label>
    );
  }
  return (
    <label className="field">
      <span>어느 학과의 표예요?</span>
      <select value={isDouble ? "복수전공" : "주전공"} onChange={(e) => onChange(e.target.value === "복수전공")}>
        {majors.map(({ area, name }) => (
          <option key={area} value={area}>{area}: {name}</option>
        ))}
      </select>
    </label>
  );
}

export default MajorChoice;
