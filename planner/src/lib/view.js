// 화면을 어떻게 볼지: 접어 둔 목록, "들은 과목 숨기기", 앱의 교과과정표를 일부러 비운 학과(emptied). 과목이나 성적은 안 바뀌고 보이는 모양만 바뀜

const toNames = (list) => (Array.isArray(list) ? list.filter((name) => typeof name === "string") : []);

// 저장된 값을 안전한 모양으로 맞춤. 처음에는 모두 펼쳐져 있음
export const normalizeView = (saved) => ({
  hideDone: saved?.hideDone === true,
  folded: toNames(saved?.folded),
  emptied: toNames(saved?.emptied),
});

export const isFolded = (view, key) => view.folded.includes(key);

// 접혀 있으면 펼치고, 펼쳐져 있으면 접음
export const toggleFold = (view, key) => ({
  ...view,
  folded: isFolded(view, key) ? view.folded.filter((k) => k !== key) : [...view.folded, key],
});
