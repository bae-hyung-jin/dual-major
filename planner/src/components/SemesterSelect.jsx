import { TERMS } from "../data/constants";

const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: 12 }, (_, i) => String(thisYear + 1 - i)); // 내년부터 11년 전까지

// 연도와 학기 고르기. 연도를 "학기 미정"으로 두면 학기는 못 고름
function SemesterSelect({ year, term, onChange }) {
  // 목록에 없는 오래된 연도로 저장된 과목도 값이 보이게 끼워 넣음
  const years = year && !YEARS.includes(year) ? [...YEARS, year] : YEARS;

  return (
    <>
      <select
        aria-label="연도"
        value={year}
        onChange={(e) => {
          const next = e.target.value;
          onChange({ year: next, term: next ? term || "10" : "" });
        }}
      >
        <option value="">학기 미정</option>
        {years.map((y) => (
          <option key={y} value={y}>{y}년</option>
        ))}
      </select>
      <select
        aria-label="학기"
        value={term}
        disabled={!year}
        onChange={(e) => onChange({ year, term: e.target.value })}
      >
        {!year && <option value="">-</option>}
        {Object.entries(TERMS).map(([code, name]) => (
          <option key={code} value={code}>{name}</option>
        ))}
      </select>
    </>
  );
}

export default SemesterSelect;
