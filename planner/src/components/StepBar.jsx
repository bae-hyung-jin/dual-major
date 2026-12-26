import { getNextAction, getSteps } from "../lib/pages";

const DEFAULT_VALUES = { done: "끝남", now: "지금 할 일", open: "보러 가기", wait: "아직" };

// 모든 화면 위에 있는 진행 단계: 학과 고르기 → 성적 넣기 → 남은 학점 → 다음 학기.
// 끝난 단계는 ✓, 지금 할 단계는 진하게. 누르면 그 화면으로 감. 아래 줄에는 다음에 할 일 하나만 보여 줌
// values = 단계마다 보여 줄 짧은 결과. { major: "2022년 입학", grades: "24과목", ... }
function StepBar({ page, hasMajor, courseCount, values, onMove }) {
  const steps = getSteps(page, hasMajor, courseCount);
  const next = getNextAction(page, hasMajor, courseCount);

  return (
    <section className="step-bar" aria-label="진행 단계">
      <ol>
        {steps.map(({ id, label, page: target, state }, i) => (
          <li key={id} className={state}>
            <button type="button" aria-current={state === "now" ? "step" : undefined} onClick={() => onMove(target)}>
              <span className="step-dot" aria-hidden="true">{state === "done" ? "✓" : i + 1}</span>
              <span className="step-name">{label}</span>
              <span className="step-value">{values[id] || DEFAULT_VALUES[state]}</span>
              {state === "done" && <span className="only-reader">끝남</span>}
            </button>
          </li>
        ))}
      </ol>
      {next && (
        <div className="step-next">
          <p>
            <strong>{next.title}</strong>
            <span>{next.text}</span>
          </p>
          {next.page && (
            // 화면이 바뀌면 새 버튼으로 그려서, 키보드로 쓸 때 새 화면의 제목부터 읽게 함
            <button key={page} type="button" className="main-btn" onClick={() => onMove(next.page)}>{next.label}</button>
          )}
        </div>
      )}
    </section>
  );
}

export default StepBar;
