// "성적 가져오기" 북마크의 주소 만들기와, 북마크가 보낸 성적 받기.

export const PORTAL_ORIGIN = "https://info.seowon.ac.kr";

// 앱의 주소. HTML 파일을 직접 연 경우(file://)에는 받을 주소가 없어서 빈 글자
export const getAppUrl = ({ protocol, origin, pathname }) =>
  protocol === "http:" || protocol === "https:" ? origin + pathname : "";

// 코드 글자(source)를 javascript: 주소로 바꿈. 북마크를 누르면 지금 보는 화면에서 이 코드가 실행됨
export function makeBookmarklet(source, appUrl) {
  const code = source
    .replace(/^\s*\/\/.*$/gm, "") // 주석 줄 지우기
    .replace(/\n\s*/g, "\n") // 들여쓰기와 빈 줄을 지워 짧게
    .replace('"__APP_URL__"', () => JSON.stringify(appUrl));
  return `javascript:${encodeURIComponent(code.trim())}`;
}

// 북마크가 연 탭이면(#import) 포털 탭에 준비됐다고 알리고 성적을 기다림. 정리 함수를 돌려줌
export function listenForGrades(win, onReceive) {
  if (win.location.hash !== "#import") return () => {};
  if (!win.opener) {
    onReceive(null); // 포털 탭과 연결이 끊긴 채로 열림 → 복사해서 넣도록 안내
    return () => {};
  }

  const handleMessage = (event) => {
    // 아무 사이트나 성적인 척 보낼 수 없게, 학교 포털이면서 나를 연 탭이 보낸 것만 받음
    if (event.origin !== PORTAL_ORIGIN || event.source !== win.opener) return;
    if (event.data?.type !== "seowon-credit:grades") return;
    // 새로고침했을 때 또 기다리지 않게 주소의 #import를 지움. 화면을 옮기기 전에 지워야 뒤로 가도 안 남음
    win.history.replaceState(null, "", win.location.pathname + win.location.search);
    onReceive(event.data.payload);
    win.opener.postMessage({ type: "seowon-credit:received" }, PORTAL_ORIGIN);
  };

  win.addEventListener("message", handleMessage);
  win.opener.postMessage({ type: "seowon-credit:ready" }, PORTAL_ORIGIN);
  return () => win.removeEventListener("message", handleMessage);
}
