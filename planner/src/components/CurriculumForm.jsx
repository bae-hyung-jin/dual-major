import { useState } from "react";
import { makeItem } from "../lib/curriculum";
import CurriculumFields from "./CurriculumFields";

const EMPTY = { grade: "1", term: "10", kind: "전필", name: "", credit: "" };

// 교과과정표에 과목 하나씩 넣기
function CurriculumForm({ onAdd }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const item = makeItem(form);
    if (!item) return setError("과목명과 학점(숫자)을 확인해 주세요.");
    setError("");
    onAdd(item);
    setForm({ ...form, name: "", credit: "" }); // 같은 학기 과목을 이어서 넣기 쉽게 나머지는 남김
  };

  return (
    <details className="import">
      <summary>과목 하나씩 넣기</summary>
      <form className="course-form" onSubmit={handleSubmit}>
        <CurriculumFields value={form} onChange={(part) => setForm({ ...form, ...part })} />
        <button type="submit" className="main-btn">넣기</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </details>
  );
}

export default CurriculumForm;
