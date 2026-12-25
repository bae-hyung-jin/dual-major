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

// 처음 쓰는 순서는 학과 고르기 → 성적 넣기 → 남은 학점 보기. 지금 화면에서 할 일을 마쳤을 때 갈 다음 화면
export function getNextStep(page, hasGuide, courseCount) {
  if (page === "settings" && hasGuide && courseCount === 0) return { page: "grades", label: "다음: 성적 넣기" };
  if (page === "grades" && courseCount > 0 && !hasGuide) return { page: "settings", label: "다음: 내 학과 고르기" };
  if ((page === "settings" || page === "grades") && hasGuide && courseCount > 0) {
    return { page: "home", label: "다음: 남은 학점 보기" };
  }
  return null;
}
