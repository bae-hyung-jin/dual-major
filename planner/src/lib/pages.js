// 화면 목록. 메뉴와 "돌아가기" 버튼이 같이 씀. sections는 메뉴를 펼치면 나오는 그 화면 안의 자리이고, id는 그 자리의 id와 같음
export const PAGES = [
  {
    id: "home",
    label: "메인",
    sections: [
      { id: "areas", label: "영역별 남은 학점" },
      { id: "gpa", label: "평균 평점" },
      { id: "ge-areas", label: "교양 대영역" },
      { id: "extra", label: "비교과와 CUKI" },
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

// 처음 쓰는 순서. 모든 화면 위의 진행 단계 막대가 씀
const STEPS = [
  { id: "major", label: "학과 고르기", page: "settings" },
  { id: "grades", label: "성적 넣기", page: "grades" },
  { id: "left", label: "남은 학점", page: "home" },
  { id: "plan", label: "다음 학기", page: "curriculum" },
];

// 단계마다 상태: done(끝남), now(지금 할 단계, 하나뿐), open(볼 수 있음), wait(앞 단계를 먼저 해야 함)
export function getSteps(page, hasMajor, courseCount) {
  const hasGrades = courseCount > 0;
  const isReady = hasMajor && hasGrades;
  const isPlanning = page === "curriculum" || page === "simulator";
  const state = {
    major: hasMajor ? "done" : "now",
    grades: hasGrades ? "done" : hasMajor ? "now" : "wait",
    left: !isReady ? "wait" : isPlanning ? "done" : "now",
    plan: !isReady ? "wait" : isPlanning ? "now" : "open",
  };
  return STEPS.map((step) => ({ ...step, state: state[step.id] }));
}

// 지금 화면에서 다음에 할 일 하나. 이미 그 화면에 있으면 page 없이 안내만 하고, 더 권할 것이 없으면 null
export function getNextAction(page, hasMajor, courseCount) {
  if (!hasMajor) {
    if (page === "settings") return { title: "내 학과를 골라 주세요", text: "아래에서 입학 연도와 학과를 고르고 저장하면 돼요." };
    return { page: "settings", label: "학과 고르기", title: "먼저 내 학과를 골라요", text: "졸업에 필요한 학점이 저절로 채워져요." };
  }
  if (courseCount === 0) {
    if (page === "grades") return { title: "성적을 넣어 주세요", text: "아래에서 넣는 방법을 하나 고르면 돼요." };
    return { page: "grades", label: "성적 넣기", title: "이제 성적을 넣어요", text: "학교 포털에서 한 번에 가져오거나 직접 넣어요." };
  }
  if (page === "grades" || page === "settings") {
    return { page: "home", label: "남은 학점 보기", title: "다 넣었어요", text: "졸업까지 얼마나 남았는지 확인해요." };
  }
  if (page === "home") {
    return { page: "curriculum", label: "들을 과목 찾기", title: "다음 학기를 준비해요", text: "아직 안 들은 전공 과목을 학기별로 볼 수 있어요." };
  }
  if (page === "curriculum") {
    return { page: "simulator", label: "평점 미리 보기", title: "평점도 미리 계산해 봐요", text: "예상 성적을 고르면 평균이 바로 나와요." };
  }
  return null;
}
