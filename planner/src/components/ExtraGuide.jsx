// ?raw를 붙이면 파일을 실행하지 않고 글자 그대로 가져옴 (Vite 기능)
import extraSource from "../bookmarklet/extra.js?raw";
import { getAppUrl, SEMS_ORIGIN } from "../lib/bookmarklet";
import BookmarkSetup from "./BookmarkSetup";
import SchoolLink from "./SchoolLink";

const appUrl = getAppUrl(window.location);

// 북마크로 비교과와 CUKI 점수를 가져오는 방법 안내
function ExtraGuide() {
  return (
    <div className="guide">
      <BookmarkSetup label="비교과 가져오기" source={extraSource} appUrl={appUrl} />
      <h3>비교과를 가져올 때</h3>
      <ol>
        <li>
          <SchoolLink href={`${SEMS_ORIGIN}/client/main/main/main/mainView.do`}>SEMS+</SchoolLink>에 로그인해요.
        </li>
        <li>인증 &gt; 내 인증 현황 &gt; 비교과 졸업인증을 차례로 눌러요.</li>
        <li>북마크바의 &ldquo;비교과 가져오기&rdquo;를 눌러요.</li>
        <li>{appUrl ? "이 학점계산기 탭으로 돌아오면 숫자를 확인하고 넣어요." : "화면에 뜬 상자의 숫자를 “직접 입력”에 넣어요."}</li>
      </ol>
      <p className="hint">직접 연 화면에서 비교과 개수와 CUKI 점수만 읽어요. 이름과 학번, 비밀번호는 가져오지 않아요.</p>
    </div>
  );
}

export default ExtraGuide;
