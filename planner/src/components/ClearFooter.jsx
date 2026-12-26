import { jumpTo } from "../lib/jump";

// 화면 맨 아래의 "캐시 지우기". 누르면 저장과 지우기가 모여 있는 설정의 "저장된 내 정보"로 바로 감
function ClearFooter({ onMove }) {
  const handleClick = () => {
    onMove("settings");
    jumpTo("my-data");
  };

  return (
    <footer className="clear-footer">
      <span className="hint">입력한 내용은 이 브라우저에만 저장돼요.</span>
      <button type="button" className="sub-btn" onClick={handleClick}>캐시 지우기</button>
    </footer>
  );
}

export default ClearFooter;
