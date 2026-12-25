import { useState } from "react";
import { parseCurriculumText } from "../lib/curriculum";

// 엑셀이나 구글 시트에서 복사한 표를 한 번에 넣기
function CurriculumPaste({ onAdd }) {
  const [text, setText] = useState("");
  const [isDouble, setIsDouble] = useState(false);
  const [message, setMessage] = useState("");

  const handleAdd = () => {
    const { items, skipped } = parseCurriculumText(text, isDouble);
    if (items.length > 0) {
      onAdd(items);
      setText("");
    }
    const skippedText = skipped.length > 0 ? ` 읽지 못한 과목: ${skipped.join(", ")}` : "";
    setMessage(
      (items.length > 0 ? `${items.length}과목을 넣었어요.` : "넣을 수 있는 과목이 없어요. 칸 순서를 확인해 주세요.") + skippedText,
    );
  };

  return (
    <details className="import">
      <summary>표 붙여 넣기 (엑셀, 구글 시트)</summary>
      <p className="hint">
        시트에서 제목 줄까지 복사해서 붙여 넣어요. 학년, 학기, 이수구분, 과목명, 학점 칸이 있으면 돼요.
      </p>
      <textarea
        aria-label="교과과정표"
        rows={5}
        value={text}
        placeholder={"학년\t학기\t이수구분\t과목명\t학점\n1\t1\t전필\t예시 과목\t3"}
        onChange={(e) => setText(e.target.value)}
      />
      <label className="check">
        <input type="checkbox" checked={isDouble} onChange={(e) => setIsDouble(e.target.checked)} />
        복수전공 학과의 표예요
      </label>
      <button type="button" className="main-btn" onClick={handleAdd}>표 넣기</button>
      {message && <p className="hint" role="status">{message}</p>}
    </details>
  );
}

export default CurriculumPaste;
