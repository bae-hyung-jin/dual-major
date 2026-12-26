import { useState } from "react";
import { pasteFromClipboard } from "../lib/paste";

// 학교 화면을 통째로 복사해서 붙여 넣는 방법. children = 어느 화면을 여는지(목록의 첫 줄들)
function PasteGuide({ children }) {
  const [isBlocked, setIsBlocked] = useState(false);

  return (
    <div className="guide">
      <ol>
        {children}
        <li>그 화면에서 <kbd>Ctrl</kbd> + <kbd>A</kbd>, <kbd>Ctrl</kbd> + <kbd>C</kbd>를 차례로 눌러 통째로 복사해요.</li>
        <li>
          여기로 돌아와서 <kbd>Ctrl</kbd> + <kbd>V</kbd>를 누르거나 아래 버튼을 눌러요.
          <br />
          <button type="button" className="main-btn" onClick={async () => setIsBlocked(!(await pasteFromClipboard()))}>
            복사한 것 붙여 넣기
          </button>
          {isBlocked && (
            <span className="error" role="alert"> 브라우저가 막았어요. 화면의 빈 곳을 한 번 누르고 Ctrl + V를 눌러 주세요.</span>
          )}
        </li>
        <li>가져온 것을 확인하고 넣어요.</li>
      </ol>
      <p className="hint">맥은 Ctrl 대신 ⌘를 눌러요. 화면에 같이 있던 이름과 학번은 저장하지 않아요.</p>
    </div>
  );
}

export default PasteGuide;
