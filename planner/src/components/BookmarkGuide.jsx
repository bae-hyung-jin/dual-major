// ?raw를 붙이면 파일을 실행하지 않고 글자 그대로 가져옴 (Vite 기능)
import collectSource from "../bookmarklet/collect.js?raw";
import { PORTAL_ORIGIN } from "../lib/bookmarklet";
import BookmarkSetup from "./BookmarkSetup";
import SchoolLink from "./SchoolLink";

// 북마크로 성적을 가져오는 방법 안내
function BookmarkGuide({ appUrl }) {
  return (
    <div className="guide">
      <BookmarkSetup label="성적 가져오기" source={collectSource} appUrl={appUrl} />

      <h3>성적을 가져올 때</h3>
      <ol>
        <li>
          <SchoolLink href={PORTAL_ORIGIN}>학교 포털</SchoolLink>에 로그인하고 성적조회 화면(학사서비스 &gt; 성적정보)을 열어요.
        </li>
        <li>북마크바의 &ldquo;성적 가져오기&rdquo;를 눌러요.</li>
        {appUrl ? (
          <li>이 학점계산기 탭으로 돌아오면 과목을 확인하고 넣어요.</li>
        ) : (
          <li>포털 화면에 뜬 상자에서 &ldquo;복사하기&rdquo;를 누르고, 위의 &ldquo;붙여 넣기&rdquo;에 넣어요.</li>
        )}
      </ol>
      <p className="hint">
        비밀번호와 학번은 묻지 않아요. 로그인된 내 화면에서 과목, 학점, 성적만 읽어서 이 브라우저에만 저장해요. 폰에서는 안
        되니, PC에서 가져온 뒤 설정의 &ldquo;파일로 저장&rdquo;으로 옮겨 주세요.
      </p>
    </div>
  );
}

export default BookmarkGuide;
