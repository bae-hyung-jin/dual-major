// 목표 평점까지 남은 학점에서 평균 몇 점이 필요한지.
// 남은 학점 칸을 비워 두면 졸업까지 남은 학점(creditsLeft)으로 계산함
function TargetGpa({ target, remaining, creditsLeft, onChange, getNeeded }) {
  const credits = remaining.trim() === "" ? creditsLeft : Number(remaining);
  const needed = getNeeded(credits, Number(target));

  let result;
  if (needed === null) result = "목표 평점(4.5 이하)과 남은 학점을 0보다 큰 숫자로 넣어 주세요.";
  else if (needed > 4.5) result = `남은 ${credits}학점을 모두 A+로 받아도 목표에 닿지 않아요.`;
  else if (needed === 0) result = "남은 성적과 상관없이 목표를 넘어요.";
  else result = `남은 ${credits}학점에서 평균 ${needed.toFixed(2)} 이상 받으면 돼요.`;

  return (
    <div className="panel">
      <div className="field-grid two">
        <label className="field">
          <span>목표 평점</span>
          <input inputMode="decimal" value={target} onChange={(e) => onChange({ target: e.target.value })} />
        </label>
        <label className="field">
          <span>평점 받을 남은 학점</span>
          <input
            inputMode="decimal"
            value={remaining}
            placeholder={`졸업까지 ${creditsLeft}`}
            onChange={(e) => onChange({ remaining: e.target.value })}
          />
        </label>
      </div>
      <p className="answer" role="status">{result}</p>
      <p className="hint">위에서 고른 예상 성적까지 받았다고 보고 계산해요. P/N 과목은 평점에 안 들어가니 남은 학점에서 빼 주세요.</p>
    </div>
  );
}

export default TargetGpa;
