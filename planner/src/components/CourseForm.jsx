import { useState } from "react";
import { GRADES } from "../data/constants";
import { isGeneral, parseCredit } from "../lib/calc";
import { makeCourse, suggestGeArea } from "../lib/course";
import AreaSelect from "./AreaSelect";
import GeAreaSelect from "./GeAreaSelect";
import SemesterSelect from "./SemesterSelect";

// 과목 입력 폼. "추가"와 "수정"에서 같이 씀.
// initial: 처음 채워 둘 값 / onSubmit: 완성된 과목을 받을 함수 / onCancel, onDelete: 있으면 취소, 삭제 버튼이 생김
function CourseForm({ initial, submitLabel, onSubmit, onCancel, onDelete, majorType }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");

  // 바뀐 칸만 덮어쓰기. 예: change({ name: "운영체제" })
  const change = (part) => setForm({ ...form, ...part });

  const handleSubmit = (e) => {
    e.preventDefault(); // 폼을 보내면 페이지가 새로고침되는 브라우저 기본 동작 막기
    if (!form.name.trim()) return setError("과목명을 입력해 주세요.");
    if (parseCredit(form.credit) === null) return setError("학점은 0보다 크고 30 이하인 숫자로 입력해 주세요.");

    setError("");
    onSubmit(makeCourse(form));
    // 추가할 때는 다음 과목을 바로 쓸 수 있게 비움. 학기는 같은 학기를 이어서 넣도록 남겨 둠
    if (!onCancel) setForm({ ...initial, year: form.year, term: form.term });
  };

  return (
    <form className="course-form" onSubmit={handleSubmit}>
      <SemesterSelect year={form.year} term={form.term} onChange={change} />
      <input
        className="name-input"
        placeholder="과목명"
        aria-label="과목명"
        value={form.name}
        onChange={(e) => {
          const name = e.target.value;
          // 대영역이 비어 있을 때만, 아는 교양필수 과목이면 같이 채움 (직접 고른 값은 안 건드림)
          change(form.geArea ? { name } : { name, geArea: suggestGeArea(name, form.area) });
        }}
      />
      <input
        className="credit-input"
        placeholder="학점"
        aria-label="학점"
        inputMode="decimal"
        value={form.credit}
        onChange={(e) => change({ credit: e.target.value })}
      />
      <select aria-label="성적" value={form.grade} onChange={(e) => change({ grade: e.target.value })}>
        <option value="">성적 미정</option>
        {GRADES.map((grade) => (
          <option key={grade} value={grade}>{grade}</option>
        ))}
      </select>
      <AreaSelect
        value={form.area}
        majorType={majorType}
        onChange={(area) => change({ area, geArea: suggestGeArea(form.name, area) })}
      />
      {isGeneral(form) && <GeAreaSelect value={form.geArea} onChange={(geArea) => change({ geArea })} />}
      <button type="submit" className="main-btn">{submitLabel}</button>
      {onCancel && <button type="button" className="sub-btn" onClick={onCancel}>취소</button>}
      {onDelete && <button type="button" className="delete-btn" onClick={onDelete}>이 과목 삭제</button>}
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

export default CourseForm;
