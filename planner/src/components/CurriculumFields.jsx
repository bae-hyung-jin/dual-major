import { KINDS } from "../lib/curriculum";

// 교과과정표 과목 하나의 입력칸들. 직접 넣기와 PDF에서 읽은 과목 고치기에서 같이 씀.
// 값이 ""이면(PDF에서 못 읽음) "학년 선택"처럼 보임
function CurriculumFields({ value, onChange, name = "교과과정" }) {
  const select = (field, label, options) => (
    <select aria-label={`${name} ${label}`} value={value[field]} onChange={(e) => onChange({ [field]: e.target.value })}>
      {value[field] === "" && <option value="">{label} 선택</option>}
      {options.map(([key, text]) => (
        <option key={key} value={key}>{text}</option>
      ))}
    </select>
  );

  return (
    <>
      {select("grade", "학년", ["1", "2", "3", "4", "5", "6"].map((grade) => [grade, `${grade}학년`]))}
      {select("term", "학기", [["10", "1학기"], ["20", "2학기"]])}
      {select("kind", "이수구분", Object.keys(KINDS).map((kind) => [kind, kind]))}
      <input
        className="name-input"
        placeholder="과목명"
        aria-label={`${name} 과목명`}
        value={value.name}
        onChange={(e) => onChange({ name: e.target.value })}
      />
      <input
        className="credit-input"
        placeholder="학점"
        aria-label={`${name} 학점`}
        inputMode="decimal"
        value={value.credit}
        onChange={(e) => onChange({ credit: e.target.value })}
      />
    </>
  );
}

export default CurriculumFields;
