// 화면 안의 자리(id)로 바로 감. 화면을 막 옮겼을 때도 되게, 새 화면이 그려진 다음에 찾음.
// 그 자리가 아직 없으면(예: 성적이 없어서 평균 평점이 안 보임) 화면 맨 위에 그대로 있음
export function jumpTo(id) {
  setTimeout(() => {
    const target = document.getElementById(id);
    if (!target) return;
    if (target.tagName === "BUTTON") target.click(); // 접혀 있는 "넣기" 상자는 버튼이라서 눌러 펼침
    if (target.tagName === "DETAILS") target.open = true;
    (document.getElementById(id) ?? target).scrollIntoView?.();
  }, 0);
}
