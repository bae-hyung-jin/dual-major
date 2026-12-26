// 북마크의 주소 만들기와, 북마크가 보낸 것 받기. 북마크 하나가 성적, 교과과정표, 비교과를 모두 가져옴.

export const BOOKMARK_NAME = "학점계산기로 가져오기";

export const PORTAL_ORIGIN = "https://info.seowon.ac.kr";
export const SCHOOL_ORIGIN = "https://www.seowon.ac.kr";
export const SEMS_ORIGIN = "https://semsplus.seowon.ac.kr";

// 가져오는 것마다 앱을 여는 주소(hash), 보내는 곳(origin), 보내는 것의 이름(type)
const SENDERS = {
  grades: { hash: "#import", origin: PORTAL_ORIGIN, type: "seowon-credit:grades" },
  curriculum: { hash: "#import-curriculum", origin: SCHOOL_ORIGIN, type: "seowon-credit:curriculum" },
  extra: { hash: "#import-extra", origin: SEMS_ORIGIN, type: "seowon-credit:extra" },
};

// 탭 이름. 같은 이름으로 열면 새 탭을 또 만들지 않고 그 탭을 다시 씀.
// "seowon-credit"은 bookmarklet/shared.js에도 적혀 있음
export const APP_TAB = "seowon-credit";
export const SCHOOL_TAB = "seowon-school";

const findKind = (hash) => Object.keys(SENDERS).find((kind) => SENDERS[kind].hash === hash);

// 북마크가 붙인 # 주소인지
export const isBookmarkHash = (hash) => findKind(hash) !== undefined;

// 앱의 주소. HTML 파일을 직접 연 경우(file://)에는 받을 주소가 없어서 빈 글자
export const getAppUrl = ({ protocol, origin, pathname }) =>
  protocol === "http:" || protocol === "https:" ? origin + pathname : "";

// 코드 글자(source)를 javascript: 주소로 바꿈. 북마크를 누르면 지금 보는 화면에서 이 코드가 실행됨
// parts = { 이름: "__이름__" 자리에 넣을 코드 }
export function makeBookmarklet(source, parts, appUrl) {
  const code = Object.entries(parts)
    .reduce((text, [name, part]) => text.replace(`"__${name}__";`, () => part), source)
    .replace(/^\s*\/\*.*\*\/$/gm, "") // 검사 도구에게 하는 말 지우기
    .replace(/^\s*\/\/.*$/gm, "") // 주석 줄 지우기
    .replace(/\n\s*/g, "\n") // 들여쓰기와 빈 줄을 지워 짧게
    .replace('"__APP_URL__"', () => JSON.stringify(appUrl));
  return `javascript:${encodeURIComponent(code.trim())}`;
}

// 나를 연 탭이거나, 내가 연 탭(또는 거기서 열린 창)인지
function isRelated(source, win) {
  if (!source) return false;
  if (source === win.opener) return true;
  let tab = source.opener;
  for (let step = 0; tab && step < 3; step += 1) {
    if (tab === win) return true;
    tab = tab.opener;
  }
  return false;
}

// 북마크가 보내는 것을 기다림. 받으면 onReceive(종류, 내용)을 부름. 정리 함수를 돌려줌
export function listenForBookmark(win, onReceive) {
  win.name = APP_TAB; // 북마크가 이 이름으로 이 탭을 찾아옴

  const handleMessage = (event) => {
    // 아무 사이트나 보낼 수 없게, 정해진 학교 주소이면서 나와 이어진 탭이 보낸 것만 받음
    const kind = Object.keys(SENDERS).find((name) => SENDERS[name].type === event.data?.type);
    if (!kind || event.origin !== SENDERS[kind].origin || !isRelated(event.source, win)) return;
    // 새로고침했을 때 또 기다리지 않게 주소의 # 뒤를 지움. 화면을 옮기기 전에 지워야 뒤로 가도 안 남음
    if (isBookmarkHash(win.location.hash)) {
      win.history.replaceState(null, "", win.location.pathname + win.location.search);
    }
    onReceive(kind, event.data.payload);
    event.source.postMessage({ type: "seowon-credit:received" }, event.origin);
  };
  win.addEventListener("message", handleMessage);

  // 북마크가 새로 연 탭이면 보낸 탭에 준비됐다고 알림
  const opened = findKind(win.location.hash);
  if (opened && win.opener) win.opener.postMessage({ type: "seowon-credit:ready" }, SENDERS[opened].origin);
  if (opened && !win.opener) onReceive(opened, null); // 보낸 탭과 연결이 끊긴 채로 열림 → 복사해서 넣도록 안내

  return () => win.removeEventListener("message", handleMessage);
}
