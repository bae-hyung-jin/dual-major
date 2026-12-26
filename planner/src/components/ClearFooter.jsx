import { contactUrl } from "../lib/contact";
import { jumpTo } from "../lib/jump";
import ContactLink from "./ContactLink";

// 화면 맨 아래의 "문의하기"(학생이 씀), "관리자 로그인"(관리자만 씀)과 "캐시 지우기". 캐시 지우기를 누르면 설정의 "저장된 내 정보"로 바로 감
function ClearFooter({ showClear = true, onMove, onAdmin }) {
  const handleClick = () => {
    onMove("settings");
    jumpTo("my-data");
  };

  return (
    <footer className="clear-footer">
      {contactUrl && (
        <div className="contact-row">
          <p>
            <strong>도움이 필요한가요?</strong>
            <span className="hint">오류나 바라는 점을 누구나 보낼 수 있어요. 학번, 비밀번호, 성적은 적지 마세요.</span>
          </p>
          <ContactLink />
        </div>
      )}
      <span className="hint">입력한 내용은 이 브라우저에만 저장돼요.</span>
      <div className="button-row">
        {onAdmin && (
          <button type="button" className="sub-btn" onClick={onAdmin}>관리자 로그인</button>
        )}
        {showClear && (
          <button type="button" className="sub-btn" onClick={handleClick}>캐시 지우기</button>
        )}
      </div>
    </footer>
  );
}

export default ClearFooter;
