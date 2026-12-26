// 화면 목록. 메뉴와 "돌아가기" 버튼이 같이 씀. sections는 메뉴를 펼치면 나오는 그 화면 안의 자리이고, id는 그 자리의 id와 같음
export const PAGES = [
  {
    id: "home",
    label: "메인",
    sections: [
      { id: "areas", label: "영역별 남은 학점" },
      { id: "ge-areas", label: "교양 대영역" },
      { id: "extra", label: "비교과와 CUKI" },
      { id: "gpa", label: "평균 평점" },
    ],
  },
  {
    id: "grades",
    label: "성적",
    sections: [
      { id: "add", label: "성적 넣기" },
      { id: "list", label: "학기별 성적" },
    ],
  },
  {
    id: "curriculum",
    label: "교과과정표",
    sections: [
      { id: "add", label: "과목 넣기" },
      { id: "major-left", label: "남은 전공" },
      { id: "list", label: "학년별 과목" },
    ],
  },
  {
    id: "simulator",
    label: "시뮬레이터",
    sections: [
      { id: "this-semester", label: "이번 학기 과목" },
      { id: "target", label: "목표 평점" },
      { id: "cut", label: "상대평가 A 인원" },
    ],
  },
  {
    id: "settings",
    label: "설정",
    sections: [
      { id: "my-major", label: "내 전공" },
      { id: "credits", label: "필요 학점 직접 고치기" },
      { id: "my-data", label: "저장과 캐시 지우기" },
    ],
  },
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
