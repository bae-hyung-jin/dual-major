import { useState } from "react";

// 필요 학점 숫자 입력칸.
// 다 지우고 새로 쓰는 중에는 빈칸이 될 수 있어서, 쓰는 동안의 글자(draft)를 따로 갖고 있다가
// 0 이상의 숫자일 때만 진짜 설정값으로 올려 보냄
function NumberField({ label, value, onChange }) {
  const [draft, setDraft] = useState(null); // null이면 쓰는 중이 아님 → 설정값을 그대로 보여 줌

  const handleChange = (e) => {
    const next = e.target.value;
    setDraft(next);
    const number = Number(next);
    if (next.trim() !== "" && Number.isFinite(number) && number >= 0) onChange(number);
  };

  return (
    <label className="field">
      <span>{label}</span>
      <input
        inputMode="decimal"
        value={draft ?? String(value)}
        onChange={handleChange}
        onBlur={() => setDraft(null)} // 이상한 값을 쓰고 나가면 마지막 정상값으로 돌아감
      />
    </label>
  );
}

export default NumberField;
