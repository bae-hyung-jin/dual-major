import { useState } from "react";
// ?raw를 붙이면 파일을 실행하지 않고 글자 그대로 가져옴 (Vite 기능)
import mainSource from "../bookmarklet/main.js?raw";
import sharedSource from "../bookmarklet/shared.js?raw";
import gradesSource from "../bookmarklet/collect.js?raw";
import curriculumSource from "../bookmarklet/curriculum.js?raw";
import extraSource from "../bookmarklet/extra.js?raw";
import { BOOKMARK_NAME, makeBookmarklet } from "../lib/bookmarklet";

const PARTS = { SHARED: sharedSource, GRADES: gradesSource, CURRICULUM: curriculumSource, EXTRA: extraSource };

// 북마크를 북마크바에 넣는 방법. 성적, 교과과정표, 비교과 화면에서 모두 같은 북마크를 씀
function BookmarkSetup({ appUrl }) {
  const [clicked, setClicked] = useState(false);

  // React는 안전을 위해 href에 javascript: 주소를 못 넣게 막음.
  // 여기서는 우리가 만든 코드라서, 화면에 그려진 뒤 진짜 태그(node)에 직접 넣음
  const setBookmarkAddress = (node) => node?.setAttribute("href", makeBookmarklet(mainSource, PARTS, appUrl));

  return (
    <>
      <h3>처음 한 번만</h3>
      <p className="hint">북마크 하나로 성적, 교과과정표, 비교과를 모두 가져와요. 이미 넣었으면 건너뛰세요.</p>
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
            {BOOKMARK_NAME}
          </a>
          {clicked && (
            <span className="error" role="alert">누르지 말고, 주소창 아래의 북마크바로 끌어다 놓아 주세요.</span>
          )}
        </li>
      </ol>
    </>
  );
}

export default BookmarkSetup;
