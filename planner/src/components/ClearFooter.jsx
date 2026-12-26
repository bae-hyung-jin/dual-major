import { jumpTo } from "../lib/jump";

// 화면 맨 아래의 "관리자"와 "캐시 지우기". 캐시 지우기를 누르면 설정의 "저장된 내 정보"로 바로 감
function ClearFooter({ showClear = true, onMove, onAdmin }) {
  const handleClick = () => {
    onMove("settings");
    jumpTo("my-data");
  };

  return (
    <footer className="clear-footer">
      <span className="hint">입력한 내용은 이 브라우저에만 저장돼요.</span>
      <div className="button-row">
        {onAdmin && (
          <button type="button" className="sub-btn" onClick={onAdmin}>관리자</button>
        )}
        {showClear && (
          <button type="button" className="sub-btn" onClick={handleClick}>캐시 지우기</button>
        )}
      </div>
    </footer>
  );
}

export default ClearFooter;
