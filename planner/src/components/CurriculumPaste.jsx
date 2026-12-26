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
    const skippedText = skipped.length > 0 ? ` 읽지 못한 과목: ${skipped.join(", ")}` : "";
    if (items.length === 0) {
      setError("넣을 수 있는 과목이 없어요. 칸 순서를 확인해 주세요." + skippedText);
      return;
    }
    const tablesText =
      tables > 1 ? ` 표 ${tables}개가 들어 있었어요. 다른 전공의 표가 섞였으면 그 과목은 삭제해 주세요.` : "";
    setText("");
    setError("");
    onAdd(items, `${items.length}과목을 넣었어요.${skippedText}${tablesText}`);
  };

  return (
    <>
      <p className="hint">
        학과 홈페이지나 엑셀, 구글 시트의 표를 제목 줄까지 복사해서 붙여 넣어요. 학과 홈페이지에서 연도를 고를 수 있으면 내 입학 연도로 바꾸고 내 전공의 표만 복사해 주세요.
      </p>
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
