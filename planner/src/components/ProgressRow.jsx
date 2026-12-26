import { useState } from "react";
import { getPercent, isEarned } from "../lib/calc";

// "이름 / 들은 학점 / 필요 학점"과 진행 막대 한 줄. 수강 중(pending)인 학점은 연한 색으로 이어 그림.
// courses를 주면 마우스를 올리거나 눌렀을 때 그 영역에서 들은 과목을 보여 줌
function ProgressRow({ name, earned, required, pending = 0, courses = [] }) {
  const [hovered, setHovered] = useState(false); // 마우스를 올린 동안만
  const [pinned, setPinned] = useState(false); // 누르면 계속 보임. 폰과 키보드는 이것만 씀

  const left = Math.max(0, required - earned); // 넘겨 들어도 음수가 안 되게
  const earnedPercent = getPercent(earned, required);
  const pendingPercent = getPercent(earned + pending, required) - earnedPercent;
  const counted = courses.filter((c) => isEarned(c) || c.grade === "");
  const isShown = counted.length > 0 && (hovered || pinned);

  const close = () => {
    setHovered(false);
    setPinned(false);
  };

  return (
    <div
      className={counted.length > 0 ? "area-row has-peek" : "area-row"}
      // 폰은 손가락을 대도 이 이벤트가 와서, 마우스일 때만 받음
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <div className="area-text">
        <strong>
          {counted.length > 0 ? (
            <button
              type="button"
              className="peek-btn"
              aria-expanded={isShown}
              onClick={() => setPinned(!pinned)}
              onBlur={() => setPinned(false)}
            >
              {name}
            </button>
          ) : (
            name
          )}
        </strong>
        <span>
          {earned} / {required} ({left > 0 ? `남은 학점 ${left}` : "다 채웠어요"}
          {pending > 0 && `, 수강 중 ${pending}`})
        </span>
      </div>
      <div className="bar">
        <div className="bar-fill" style={{ width: `${earnedPercent}%` }} />
        <div className="bar-pending" style={{ width: `${pendingPercent}%` }} />
      </div>
      {isShown && (
        <p className="peek">
          <strong>{counted.length}과목:</strong> {counted.map((c) => `${c.name}(${c.grade || "수강 중"})`).join(", ")}
        </p>
      )}
    </div>
  );
}

export default ProgressRow;
