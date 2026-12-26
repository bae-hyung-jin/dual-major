import { useState } from "react";
import { parseCurriculumText } from "../lib/curriculum";
import MajorChoice from "./MajorChoice";

// 학과 홈페이지나 엑셀, 구글 시트에서 복사한 표를 한 번에 넣기
function CurriculumPaste({ settings, onAdd }) {
  const [text, setText] = useState("");
  const [isDouble, setIsDouble] = useState(false);
  const [error, setError] = useState("");

  const handleAdd = () => {
    const { items, skipped, tables } = parseCurriculumText(text, isDouble);
    // 학교 페이지는 표마다 연도가 다를 수 있어서, 여러 개를 한꺼번에 넣지 않음
    if (tables > 1) {
      setError(`표가 ${tables}개 들어 있어요. 다른 연도나 전공이 섞일 수 있으니 한 표씩 붙여 넣어 주세요. 이 칸 밖에서 Ctrl + V를 누르면 표를 골라서 넣을 수 있어요.`);
      return;
    }
    const skippedText = skipped.length > 0 ? ` 읽지 못한 과목: ${skipped.join(", ")}` : "";
    if (items.length === 0) {
      setError("넣을 수 있는 과목이 없어요. 칸 순서를 확인해 주세요." + skippedText);
      return;
    }
    setText("");
    setError("");
    onAdd(items, `${items.length}과목을 넣었어요.${skippedText}`);
  };

  return (
    <>
      <h3>표만 복사했을 때</h3>
      <p className="hint">엑셀이나 구글 시트의 표는 제목 줄까지 복사해서 아래 칸에 붙여 넣어요.</p>
      <textarea
        aria-label="교과과정표"
        rows={5}
        value={text}
        placeholder={"학년\t학기\t이수구분\t과목명\t학점\n1\t1\t전필\t예시 과목\t3"}
        onChange={(e) => setText(e.target.value)}
      />
      <MajorChoice settings={settings} isDouble={isDouble} onChange={setIsDouble} />
      <button type="button" className="main-btn" onClick={handleAdd}>표 넣기</button>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

export default CurriculumPaste;
