import { useState } from "react";
import ClearPanel from "./ClearPanel";

// 화면 맨 아래의 "캐시 지우기". 학교 PC처럼 같이 쓰는 컴퓨터에서 바로 지울 수 있게 어느 화면에나 있음
function ClearFooter(props) {
  const [open, setOpen] = useState(false);

  return (
    <footer className="clear-footer">
      <div className="button-row">
        <span className="hint">입력한 내용은 이 브라우저에만 저장돼요.</span>
        <button type="button" className="sub-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "닫기" : "캐시 지우기"}
        </button>
      </div>
      {open && <ClearPanel {...props} />}
    </footer>
  );
}

export default ClearFooter;
