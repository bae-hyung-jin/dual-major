import { useState } from "react";

// 이 브라우저에 저장된 정보 지우기. 되돌릴 수 없어서 한 번 더 물어봄
function ClearPanel({ courseCount, onClearGrades, onClearAll }) {
  const [asking, setAsking] = useState(null); // null | "grades" | "all"
  const [message, setMessage] = useState("");

  const ask = (what) => {
    setAsking(what);
    setMessage("");
  };

  const handleClear = () => {
    if (asking === "grades") onClearGrades();
    else onClearAll();
    setMessage(asking === "grades" ? "성적을 모두 지웠어요." : "저장된 정보를 모두 지웠어요.");
    setAsking(null);
  };

  return (
    <div className="panel">
      <p>학교에 있는 성적은 그대로이고, 이 브라우저에 저장된 것만 지워요.</p>
      <div className="button-row">
        <button type="button" className="delete-btn" disabled={courseCount === 0} onClick={() => ask("grades")}>성적만 지우기</button>
        <button type="button" className="delete-btn" onClick={() => ask("all")}>모두 지우기</button>
      </div>
      {message && <p className="hint" role="status">{message}</p>}
      {asking && (
        <div className="notice" role="alert">
          <p>
            <strong>{asking === "grades" ? `과목 ${courseCount}개의 성적을 지울까요?` : "저장된 정보를 모두 지울까요?"}</strong>
          </p>
          <p>
            {asking === "grades"
              ? "시뮬레이터에 넣은 예상 성적도 같이 지워져요. 내 학과와 교과과정표는 남아요."
              : `과목 ${courseCount}개, 내 학과, 시뮬레이터, 교과과정표가 모두 지워지고 처음 상태가 돼요.`}{" "}
            지우면 되돌릴 수 없으니, 필요하면 먼저 설정에서 파일로 저장하세요.
          </p>
          <div className="button-row">
            <button type="button" className="main-btn" onClick={handleClear}>지우기</button>
            <button type="button" className="sub-btn" onClick={() => setAsking(null)}>취소</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClearPanel;
