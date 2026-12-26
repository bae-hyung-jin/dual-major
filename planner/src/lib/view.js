// 화면을 어떻게 볼지: 접어 둔 목록, 교과과정표에서 볼 과목(show), 앱의 교과과정표를 일부러 비운 학과(emptied). 과목이나 성적은 안 바뀌고 보이는 모양만 바뀜
import { isLeft, isMust } from "./curriculum.js";

const toNames = (list) => (Array.isArray(list) ? list.filter((name) => typeof name === "string") : []);

// 교과과정표에서 볼 과목 고르기. empty는 보여 줄 과목이 없을 때의 글
export const SHOWS = {
  left: { label: "남은 과목", test: isLeft, empty: "남은 과목이 없어요." },
  must: {
    label: "남은 필수",
    test: (item) => isLeft(item) && isMust(item),
    empty: "남은 필수 과목이 없어요.",
  },
  all: { label: "모든 과목", test: () => true, empty: "과목이 없어요." },
};

// 저장된 값을 안전한 모양으로 맞춤. 처음에는 남은 과목만, 모두 펼쳐서 보여 줌
export const normalizeView = (saved) => ({
  show: Object.hasOwn(SHOWS, String(saved?.show)) ? saved.show : "left",
  folded: toNames(saved?.folded),
  emptied: toNames(saved?.emptied),
});

export const isFolded = (view, key) => view.folded.includes(key);

// 접혀 있으면 펼치고, 펼쳐져 있으면 접음
export const toggleFold = (view, key) => ({
  ...view,
  folded: isFolded(view, key) ? view.folded.filter((k) => k !== key) : [...view.folded, key],
});
