import { getPercent } from "../lib/calc";

// "이름 / 들은 학점 / 필요 학점"과 진행 막대 한 줄. 수강 중(pending)인 학점은 연한 색으로 이어 그림
function ProgressRow({ name, earned, required, pending = 0 }) {
  const left = Math.max(0, required - earned); // 넘겨 들어도 음수가 안 되게
  const earnedPercent = getPercent(earned, required);
  const pendingPercent = getPercent(earned + pending, required) - earnedPercent;

  return (
    <div className="area-row">
      <div className="area-text">
        <strong>{name}</strong>
        <span>
          {earned} / {required} ({left > 0 ? `남은 학점 ${left}` : "다 채웠어요"}
          {pending > 0 && `, 수강 중 ${pending}`})
        </span>
      </div>
      <div className="bar">
        <div className="bar-fill" style={{ width: `${earnedPercent}%` }} />
        <div className="bar-pending" style={{ width: `${pendingPercent}%` }} />
      </div>
    </div>
  );
}

export default ProgressRow;
