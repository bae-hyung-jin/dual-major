import { useState } from "react";
import { getPercent, isEarned } from "../lib/calc";

// 남은 학점을 크게, 들은 학점과 필요 학점을 작게 보여 주는 진행 막대 하나.
// 남은 학점은 수강 중(pending)인 학점까지 들었다고 보고 셈. 막대에서는 연한 색으로 이어 그림.
// tile이면 옆으로 나란히 놓는 네모, 아니면 한 줄.
// courses를 주면 마우스를 올리거나 눌렀을 때 그 영역에서 들은 과목을 보여 줌
function ProgressRow({ name, earned, required, pending = 0, courses = [], tile = false }) {
  const [hovered, setHovered] = useState(false); // 마우스를 올린 동안만
  const [pinned, setPinned] = useState(false); // 누르면 계속 보임. 폰과 키보드는 이것만 씀

  const left = Math.max(0, required - earned - pending); // 넘겨 들어도 음수가 안 되게
  const isDone = earned >= required;
  const earnedPercent = getPercent(earned, required);
  const pendingPercent = getPercent(earned + pending, required) - earnedPercent;
  const counted = courses.filter((c) => isEarned(c) || c.grade === "");
  const isShown = counted.length > 0 && (hovered || pinned);

  const close = () => {
    setHovered(false);
    setPinned(false);
  };

  const sub = (
    <span className="area-sub">
      {earned} / {required}
      {pending > 0 && <>, <span>수강 중 {pending}</span></>}
    </span>
  );

  return (
    <div
      className={`area-row${tile ? " tile" : ""}${counted.length > 0 ? " has-peek" : ""}`}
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
        {!tile && sub}
        <span className={left > 0 ? "left" : "left done"}>
          {left > 0 ? `${left}학점 남음` : isDone ? "다 채웠어요" : "이번 학기면 다 채워요"}
        </span>
      </div>
      <div className="bar">
        <div className="bar-fill" style={{ width: `${earnedPercent}%` }} />
        <div className="bar-pending" style={{ width: `${pendingPercent}%` }} />
      </div>
      {tile && sub}
      {isShown && (
        <p className="peek">
          <strong>{counted.length}과목:</strong> {counted.map((c) => `${c.name}(${c.grade || "수강 중"})`).join(", ")}
        </p>
      )}
    </div>
  );
}

export default ProgressRow;
