// 화면 목록. 메뉴와 "돌아가기" 버튼이 같이 씀
export const PAGES = [
  { id: "home", label: "메인" },
  { id: "grades", label: "평점 계산" },
  { id: "requirements", label: "졸업 요건" },
  { id: "simulator", label: "시뮬레이터" },
  { id: "curriculum", label: "교과과정표" },
  { id: "settings", label: "설정" },
];

const isPage = (id) => PAGES.some((page) => page.id === id);

export const getPageLabel = (id) => PAGES.find((page) => page.id === id)?.label ?? "메인";

// 브라우저 방문 기록에 적어 둔 { page, from }을 읽음. 없거나 이상하면 메인
export function readPlace(state) {
  if (!isPage(state?.page)) return { page: "home", from: null };
  return { page: state.page, from: isPage(state.from) ? state.from : null };
}
