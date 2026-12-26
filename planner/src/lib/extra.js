export const SEMS_URL = "https://semsplus.seowon.ac.kr/client/main/main/main/mainView.do";

// 비교과와 CUKI 마일리지. 학점이 아니라서 학점 계산에는 안 들어가고 따로 보여 줌

// 처음 기준은 gradcheck-su(sql/schema.sql)에서 옮겼고, SEMS+의 "비교과 졸업인증" 화면과 같은 것을 확인함(2026년 12월).
// 학생마다 기준이 다를 수 있어서 화면에서 고칠 수 있음
export const EXTRA_ITEMS = [
  { name: "민주시민", unit: "개", required: 1 },
  { name: "창의인재", unit: "개", required: 1 },
  { name: "실용인", unit: "개", required: 1 },
  { name: "CUKI 마일리지", unit: "점", required: 150 },
];

const isCount = (value) => Number.isFinite(value) && value >= 0;

// 저장된 값을 { 이름: { required, done } } 모양으로 맞춤. 없거나 이상한 값은 처음 값으로
export const normalizeExtra = (saved) =>
  Object.fromEntries(
    EXTRA_ITEMS.map(({ name, required }) => [
      name,
      {
        required: isCount(saved?.[name]?.required) ? saved[name].required : required,
        done: isCount(saved?.[name]?.done) ? saved[name].done : 0,
      },
    ]),
  );

// 화면에 보여 줄 목록: 남은 만큼(left)까지 계산함
export const getExtraRows = (extra) =>
  EXTRA_ITEMS.map(({ name, unit }) => {
    const { required, done } = extra[name];
    return { name, unit, required, done, left: Math.max(0, required - done) };
  });

const toNumber = (text) => Number(text.replace(/,/g, ""));

// SEMS+의 "비교과 졸업인증" 화면을 복사한 글에서 개수와 점수 찾기. 북마크의 extra.js와 같은 방법
export const findExtraItems = (pasted) => {
  const text = pasted.replace(/\s+/g, " ");
  const items = [];
  // 영역 이름으로 글을 잘라서, 한 영역의 숫자가 없어도 옆 영역의 숫자를 잘못 읽지 않게 함
  for (const part of text.split(/(?=민주시민|창의인재|실용인|종합 결과)/)) {
    const name = part.match(/^(민주시민|창의인재|실용인)/)?.[0];
    const found = part.match(/최소 ?([\d,]+) ?개 ?프로그램 ?이수 ?([\d,]+) ?개 ?이수/);
    if (name && found) items.push({ name, required: toNumber(found[1]), done: toNumber(found[2]) });
  }
  const cuki = text.match(/CUKI 마일리지 점수의 총합이 ?([\d,]+) ?점 이상 ?([\d,]+) ?점 ?\/ ?([\d,]+) ?점/);
  if (cuki && cuki[1] === cuki[2]) {
    items.push({ name: "CUKI 마일리지", required: toNumber(cuki[1]), done: toNumber(cuki[3]) });
  }
  return items;
};

// 북마크나 붙여 넣기로 SEMS+에서 가져온 것에서 쓸 수 있는 항목만 고름: [{ name, unit, required, done }]
export const readExtraPayload = (payload) => {
  const list = Array.isArray(payload?.items) ? payload.items : [];
  return EXTRA_ITEMS.flatMap(({ name, unit }) => {
    const found = list.find((item) => item?.name === name);
    return isCount(found?.required) && isCount(found?.done)
      ? [{ name, unit, required: found.required, done: found.done }]
      : [];
  });
};
