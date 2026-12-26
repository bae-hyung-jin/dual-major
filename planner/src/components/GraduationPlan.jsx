import { useState } from "react";
import { getCreditsToGraduate, getEarnedCredits, getGraduationShare } from "../lib/calc";
import { assumePassed } from "../lib/course";
import AreaProgress from "./AreaProgress";
import GraduationRing from "./GraduationRing";

const TYPES = { double: "복수전공", single: "단수전공" };

// 졸업까지 몇 퍼센트 왔는지(고리)와 영역별 남은 학점을 한 상자에. 아래에는 학기당 학점과, 다른 전공 유형으로 졸업할 때와 비교
function GraduationPlan({ courses, settings, onMove }) {
  const [semesters, setSemesters] = useState("");

  // 수강 중인 과목은 모두 통과한다고 보고 계산함
  const passed = assumePassed(courses);
  const pending = getEarnedCredits(passed) - getEarnedCredits(courses);
  const plan = getCreditsToGraduate(passed, settings);
  const share = getGraduationShare(courses, passed, settings);
  const earned = getEarnedCredits(courses);

  const otherType = settings.majorType === "double" ? "single" : "double";
  const other = getCreditsToGraduate(passed, { ...settings, majorType: otherType });

  const count = Number(semesters);
  // 14.2학점을 신청할 수는 없으니 올림
  const perSemester = Number.isInteger(count) && count > 0 ? Math.ceil(plan.credits / count) : null;

  return (
    <section className="panel plan" id="areas" aria-label="영역별 남은 학점">
      <GraduationRing {...share}>
        <p className="big">
          {plan.credits > 0 ? <>졸업까지 최소 <span><strong>{plan.credits}학점</strong> 남았어요</span></> : "졸업에 필요한 학점을 다 채웠어요"}
        </p>
      </GraduationRing>
      {pending > 0 && <p className="hint">수강 중인 {pending}학점은 모두 이수한다고 보고 뺐어요.</p>}
      {earned > share.done && (
        <p className="hint">
          들은 학점은 모두 {earned}학점이에요. 영역별로 채워야 하는 학점이 더 많이 남아서, 그 영역에 들어가는 만큼만 셌어요.
        </p>
      )}
      <AreaProgress courses={courses} settings={settings} onMove={onMove} />
      {courses.length > 0 && <p className="hint">영역에 마우스를 올리거나 누르면 들은 과목이 보여요.</p>}
      {plan.credits > 0 && (
        <div className="per-semester">
          <label>
            <span>{pending > 0 ? "이번 학기 뒤 남은 학기 수" : "남은 학기 수"}</span>
            <input
              inputMode="numeric"
              value={semesters}
              placeholder="예: 2"
              onChange={(e) => setSemesters(e.target.value)}
            />
          </label>
          {perSemester !== null && <strong role="status">한 학기에 {perSemester}학점쯤 들으면 돼요.</strong>}
        </div>
      )}
      <p className="hint">
        {TYPES[otherType]}으로 졸업한다면 최소 {other.credits}학점이에요.
      </p>
    </section>
  );
}

export default GraduationPlan;
