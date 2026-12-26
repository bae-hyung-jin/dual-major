// 비교과와 CUKI 마일리지. 학점이 아니라서 학점 계산에는 안 들어가고 따로 보여 줌

// 처음 기준은 gradcheck-su(sql/schema.sql)에서 옮김. 학교 자료로는 아직 확인하지 못해서 화면에서 고칠 수 있음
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
