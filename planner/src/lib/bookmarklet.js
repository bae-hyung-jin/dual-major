// "성적 가져오기", "교과과정표 가져오기", "비교과 가져오기" 북마크의 주소 만들기와, 북마크가 보낸 것 받기.

export const PORTAL_ORIGIN = "https://info.seowon.ac.kr";
export const SCHOOL_ORIGIN = "https://www.seowon.ac.kr";
export const SEMS_ORIGIN = "https://semsplus.seowon.ac.kr";

// 북마크마다 앱을 여는 주소(hash), 보내는 곳(origin), 보내는 것의 이름(type)
const SENDERS = {
  grades: { hash: "#import", origin: PORTAL_ORIGIN, type: "seowon-credit:grades" },
  curriculum: { hash: "#import-curriculum", origin: SCHOOL_ORIGIN, type: "seowon-credit:curriculum" },
  extra: { hash: "#import-extra", origin: SEMS_ORIGIN, type: "seowon-credit:extra" },
};

// 앱의 주소. HTML 파일을 직접 연 경우(file://)에는 받을 주소가 없어서 빈 글자
export const getAppUrl = ({ protocol, origin, pathname }) =>
  protocol === "http:" || protocol === "https:" ? origin + pathname : "";

// 코드 글자(source)를 javascript: 주소로 바꿈. 북마크를 누르면 지금 보는 화면에서 이 코드가 실행됨
// shared는 북마크들이 같이 쓰는 코드
export function makeBookmarklet(source, shared, appUrl) {
  const code = source
    .replace('"__SHARED__";', () => shared)
    .replace(/^\/\*.*\*\/$/gm, "") // 검사 도구에게 하는 말 지우기
    .replace(/^\s*\/\/.*$/gm, "") // 주석 줄 지우기
    .replace(/\n\s*/g, "\n") // 들여쓰기와 빈 줄을 지워 짧게
    .replace('"__APP_URL__"', () => JSON.stringify(appUrl));
  return `javascript:${encodeURIComponent(code.trim())}`;
}

// 북마크가 연 탭이면 보낸 탭에 준비됐다고 알리고 기다림. 받으면 onReceive(종류, 내용)을 부름. 정리 함수를 돌려줌
export function listenForBookmark(win, onReceive) {
  const [kind, sender] = Object.entries(SENDERS).find(([, { hash }]) => hash === win.location.hash) ?? [];
  if (!kind) return () => {};
  if (!win.opener) {
    onReceive(kind, null); // 보낸 탭과 연결이 끊긴 채로 열림 → 복사해서 넣도록 안내
    return () => {};
  }

  const handleMessage = (event) => {
    // 아무 사이트나 보낼 수 없게, 학교 주소이면서 나를 연 탭이 보낸 것만 받음
    if (event.origin !== sender.origin || event.source !== win.opener) return;
    if (event.data?.type !== sender.type) return;
    // 새로고침했을 때 또 기다리지 않게 주소의 # 뒤를 지움. 화면을 옮기기 전에 지워야 뒤로 가도 안 남음
    win.history.replaceState(null, "", win.location.pathname + win.location.search);
    onReceive(kind, event.data.payload);
    win.opener.postMessage({ type: "seowon-credit:received" }, sender.origin);
  };

  win.addEventListener("message", handleMessage);
  win.opener.postMessage({ type: "seowon-credit:ready" }, sender.origin);
  return () => win.removeEventListener("message", handleMessage);
}
