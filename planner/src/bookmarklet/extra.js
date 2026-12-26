/* oxlint-disable no-undef, no-unused-vars */
// 북마크를 SEMS+에서 눌렀을 때 비교과를 가져오는 부분. main.js의 "__EXTRA__" 자리에 들어감.
// 주석은 한 줄을 통째로 써야 함.
//
// 하는 일: 사람이 로그인해서 열어 둔 화면에서 비교과 개수와 CUKI 점수만 골라 학점계산기로 보냄.
// 같은 화면에 있는 이름과 학번은 보내지 않고, 다른 페이지도 부르지 않음.
const importExtra = () => {
  const AREAS = ["민주시민", "창의인재", "실용인"];

  const main = document.querySelector("main, [role=main]") ?? document.body;
  const text = main.textContent.replace(/\s+/g, " ");
  const toNumber = (value) => Number(value.replace(/,/g, ""));
  const items = [];

  // "민주시민 … 최소 1개 프로그램 이수 3개 이수": 앞이 졸업 기준, 뒤가 내가 이수한 개수.
  // 영역 이름으로 글을 잘라서, 한 영역의 숫자가 없어도 옆 영역의 숫자를 잘못 읽지 않게 함
  for (const part of text.split(new RegExp(`(?=${AREAS.join("|")}|종합 결과)`))) {
    const name = AREAS.find((area) => part.startsWith(area));
    const found = part.match(/최소 ?([\d,]+) ?개 ?프로그램 ?이수 ?([\d,]+) ?개 ?이수/);
    if (name && found) items.push({ name, required: toNumber(found[1]), done: toNumber(found[2]) });
  }
  // "총합이 150점 이상 150점 / 200점 이수": 빗금 앞이 졸업 기준, 뒤가 내 점수
  const cuki = text.match(/CUKI 마일리지 점수의 총합이 ?([\d,]+) ?점 이상 ?([\d,]+) ?점 ?\/ ?([\d,]+) ?점/);
  if (cuki && cuki[1] === cuki[2]) {
    items.push({ name: "CUKI 마일리지", required: toNumber(cuki[1]), done: toNumber(cuki[3]) });
  }

  if (items.length === 0) {
    show("이 화면에서 비교과 개수를 찾지 못했어요. 로그인하고 인증 > 내 인증 현황 > 비교과 졸업인증 화면에서 눌러 주세요.");
    return;
  }

  sendToApp({
    summary: items.map(({ name, done }) => `${name} ${done}${name.startsWith("CUKI") ? "점" : "개"}`).join("\n"),
    hash: "#import-extra",
    message: { type: "seowon-credit:extra", payload: { app: "seowon-credit-extra", version: 1, items } },
  });
};
