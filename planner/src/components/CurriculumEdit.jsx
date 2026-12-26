import { useState } from "react";
import CurriculumFields from "./CurriculumFields";

// 교과과정표 과목 하나 고치기. onSave는 저장하지 못한 이유를 돌려줌(저장했으면 "")
function CurriculumEdit({ item, courses, onSave, onCancel, onDelete }) {
  const [form, setForm] = useState({ ...item, subs: item.subs.join(", ") });
  const [error, setError] = useState("");
  const listId = `subs-${item.id}`;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(onSave(form));
  };

  return (
    <form className="course-form" onSubmit={handleSubmit}>
      <CurriculumFields name={item.name} value={form} onChange={(part) => setForm({ ...form, ...part })} />
      <label className="field sub-field">
        <span>대치과목 (이 과목 대신 듣는 과목이 있으면)</span>
        <input
          list={listId}
          placeholder="과목명. 여러 개면 쉼표로 나눠요"
          value={form.subs}
          onChange={(e) => setForm({ ...form, subs: e.target.value })}
        />
        {/* 성적에 넣은 과목 이름을 골라 넣을 수 있게 */}
        <datalist id={listId}>
          {[...new Set(courses.map((c) => c.name))].map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </label>
      <button type="submit" className="main-btn">저장</button>
      <button type="button" className="sub-btn" onClick={onCancel}>취소</button>
      <button type="button" className="delete-btn" onClick={onDelete}>이 과목 삭제</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

export default CurriculumEdit;
