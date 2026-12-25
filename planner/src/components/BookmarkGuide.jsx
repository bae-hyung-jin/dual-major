import { useState } from "react";
// ?raw를 붙이면 파일을 실행하지 않고 글자 그대로 가져옴 (Vite 기능)
import collectSource from "../bookmarklet/collect.js?raw";
import { makeBookmarklet, PORTAL_ORIGIN } from "../lib/bookmarklet";

// 북마크로 성적을 가져오는 방법 안내
function BookmarkGuide({ appUrl }) {
  const [clicked, setClicked] = useState(false);

  // React는 안전을 위해 href에 javascript: 주소를 못 넣게 막음.
  // 여기서는 우리가 만든 코드라서, 화면에 그려진 뒤 진짜 태그(node)에 직접 넣음
  const setBookmarkAddress = (node) => node?.setAttribute("href", makeBookmarklet(collectSource, appUrl));

  return (
    <div className="guide">
      <h3>처음 한 번만</h3>
      <ol>
        <li>
          <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>B</kbd>를 눌러 북마크바를 켜요. 맥은 <kbd>⌘</kbd> +{" "}
          <kbd>Shift</kbd> + <kbd>B</kbd>예요.
        </li>
        <li>
          이 버튼을 마우스로 잡아서 북마크바에 끌어다 놓아요.
          <br />
          <a
            ref={setBookmarkAddress}
            className="bookmark"
            onClick={(e) => {
              e.preventDefault(); // 여기서는 실행되지 않게 막고, 끌어다 놓으라고 알려 줌
              setClicked(true);
            }}
          >
            성적 가져오기
          </a>
          {clicked && (
            <span className="error" role="alert">누르지 말고, 주소창 아래의 북마크바로 끌어다 놓아 주세요.</span>
          )}
        </li>
      </ol>

      <h3>성적을 가져올 때</h3>
      <ol>
        <li>
          <a href={PORTAL_ORIGIN} target="_blank" rel="noreferrer">학교 포털</a>에 로그인하고 성적조회 화면(학사서비스 &gt; 성적정보)을 열어요.
        </li>
        <li>북마크바의 &ldquo;성적 가져오기&rdquo;를 눌러요.</li>
        {appUrl ? (
          <li>학점계산기가 새 탭으로 열리면 과목을 확인하고 넣어요.</li>
        ) : (
          <li>포털 화면에 뜬 상자에서 &ldquo;복사하기&rdquo;를 누르고, 아래 칸에 붙여 넣어요.</li>
        )}
      </ol>
      <p className="hint">
        비밀번호와 학번은 묻지 않아요. 로그인된 내 화면에서 과목, 학점, 성적만 읽어서 이 브라우저에만 저장해요. 폰에서는 안
        되니, PC에서 가져온 뒤 설정 화면의 &ldquo;파일로 저장&rdquo;으로 옮겨 주세요.
      </p>
    </div>
  );
}

export default BookmarkGuide;
