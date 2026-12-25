import { useState } from "react";
import { getMaxACount } from "../lib/simulate";

// 상대평가 과목에서 A를 받을 수 있는 최대 인원
function CutCalculator() {
  const [people, setPeople] = useState("");
  const [percent, setPercent] = useState("40");
  const count = getMaxACount(Number(people), Number(percent));

  return (
    <div className="panel">
      <div className="field-grid two">
        <label className="field">
          <span>수강 인원</span>
          <input inputMode="numeric" value={people} placeholder="예: 30" onChange={(e) => setPeople(e.target.value)} />
        </label>
        <label className="field">
          <span>A 비율 (% 이하)</span>
          <input inputMode="decimal" value={percent} onChange={(e) => setPercent(e.target.value)} />
        </label>
      </div>
      {count !== null && (
        <p className="answer" role="status">A+와 A는 합쳐서 최대 {count}명이에요.</p>
      )}
      <p className="hint">
        2026년 2학기부터 A는 40% 이하예요. 최대 인원이라 교수님이 더 적게 줄 수도 있어요. 절대평가 과목에는 맞지 않아요.
      </p>
    </div>
  );
}

export default CutCalculator;
