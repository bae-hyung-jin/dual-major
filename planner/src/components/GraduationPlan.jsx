import { useState } from "react";
import { getCreditsToGraduate, getEarnedCredits } from "../lib/calc";
import { assumePassed } from "../lib/course";

const TYPES = { double: "복수전공", single: "단수전공" };

// 졸업까지 최소 학점, 학기당 학점, 다른 전공 유형으로 졸업할 때와 비교
function GraduationPlan({ courses, settings }) {
  const [semesters, setSemesters] = useState("");

  // 수강 중인 과목은 모두 통과한다고 보고 계산함
  const passed = assumePassed(courses);
  const pending = getEarnedCredits(passed) - getEarnedCredits(courses);
  const plan = getCreditsToGraduate(passed, settings);

  const otherType = settings.majorType === "double" ? "single" : "double";
  const other = getCreditsToGraduate(passed, { ...settings, majorType: otherType });

  const count = Number(semesters);
  // 14.2학점을 신청할 수는 없으니 올림
  const perSemester = Number.isInteger(count) && count > 0 ? Math.ceil(plan.credits / count) : null;

  return (
    <div className="panel plan">
      <p className="big">
        {plan.credits > 0 ? <>졸업까지 최소 <strong>{plan.credits}학점</strong> 남았어요</> : "졸업에 필요한 학점을 다 채웠어요"}
      </p>
      {pending > 0 && <p className="hint">수강 중인 {pending}학점은 모두 이수한다고 보고 뺐어요.</p>}
      {plan.byArea > plan.byTotal && (
        <p className="hint">졸업 전체 학점보다 영역별로 남은 학점이 더 많아서, 영역에 맞춰 계산했어요.</p>
      )}
      <p className="hint">
        {TYPES[otherType]}으로 졸업한다면 최소 {other.credits}학점이에요.
      </p>
      {plan.credits > 0 && (
        <>
          <label className="field short">
            <span>{pending > 0 ? "이번 학기 뒤 남은 학기 수" : "남은 학기 수"}</span>
            <input
              inputMode="numeric"
              value={semesters}
              placeholder="예: 2"
              onChange={(e) => setSemesters(e.target.value)}
            />
          </label>
          {perSemester !== null && <p className="hint" role="status">한 학기에 {perSemester}학점쯤 들으면 돼요.</p>}
        </>
      )}
    </div>
  );
}

export default GraduationPlan;
