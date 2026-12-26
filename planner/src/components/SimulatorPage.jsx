import { useState } from "react";
import { GRADES, RETAKE_GRADES } from "../data/constants";
import { getEarnedCredits, getGpa, getRequired, getSemesterLabel } from "../lib/calc";
import { findRetakable } from "../lib/course";
import { getNeededAverage, simulate } from "../lib/simulate";
import CourseForm from "./CourseForm";
import CutCalculator from "./CutCalculator";
import { getNowSemester } from "../lib/nowSemester";
import TargetGpa from "./TargetGpa";

const format = (gpa) => (gpa.average === null ? "-" : gpa.average.toFixed(2));

// 바뀐 것이 있을 때만 "전 → 후"로
const change = (before, after) => (before === after ? before : `${before} → ${after}`);

// 한꺼번에 고르는 버튼
const QUICK_GRADES = ["A+", "A", "B+"];

// 예상 성적 고르는 칸
function GradePicker({ name, value, grades, onChange }) {
  return (
    <select aria-label={`${name} 예상 성적`} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">안 정함</option>
      {grades.map((grade) => (
        <option key={grade} value={grade}>{grade}</option>
      ))}
    </select>
  );
}

// 여기서 넣은 예상 성적은 sim에만 저장되고, 진짜 성적(courses)은 바뀌지 않음
function SimulatorPage({ courses, settings, sim, setSim, onMove }) {
  const [adding, setAdding] = useState(false);

  const pending = courses.filter((c) => c.grade === "");
  const retakable = findRetakable(courses);
  const { semester, total } = simulate(courses, sim);
  const before = getGpa(courses);
  const after = getGpa(total);
  const creditsLeft = Math.max(0, getRequired(settings, "총학점") - getEarnedCredits(total));

  const setExpected = (id, grade) => setSim({ ...sim, expected: { ...sim.expected, [id]: grade } });
  const setAllExpected = (grade) =>
    setSim({ ...sim, expected: { ...sim.expected, ...Object.fromEntries(pending.map((c) => [c.id, grade])) } });
  const setRetake = (id, grade) => setSim({ ...sim, retakes: { ...sim.retakes, [id]: grade } });
  const setExtraGrade = (id, grade) =>
    setSim({ ...sim, extra: sim.extra.map((c) => (c.id === id ? { ...c, grade } : c)) });

  return (
    <>
      {courses.length === 0 && (
        <div className="notice undo plain">
          <span>성적을 먼저 넣으면 지금 평점에 이어서 계산해요.</span>
          <button type="button" className="main-btn" onClick={() => onMove("grades")}>성적 넣기</button>
        </div>
      )}
      <dl className="gpa result">
        <div>
          <dt>이번 학기 평균</dt>
          <dd>{format(getGpa(semester))}</dd>
        </div>
        <div>
          <dt>전체 평균</dt>
          <dd>{change(format(before), format(after))}</dd>
        </div>
        <div>
          <dt>이수 학점</dt>
          <dd>{change(getEarnedCredits(courses), getEarnedCredits(total))}</dd>
        </div>
      </dl>

      <h2 className="section-title" id="this-semester">이번 학기 과목</h2>
      <p className="hint">
        {pending.length > 0
          ? "예상 성적을 고르면 위의 평균이 바로 바뀌어요. 연습용이라 진짜 성적은 안 바뀌어요."
          : "성적 화면에서 “성적 미정”으로 넣은 과목이 여기에 나와요. 지금은 없어서, 가상 과목을 더해 볼 수 있어요."}
      </p>
      {pending.length > 1 && (
        <div className="button-row" role="group" aria-label="예상 성적 한꺼번에 고르기">
          <span className="hint">한꺼번에</span>
          {QUICK_GRADES.map((grade) => (
            <button key={grade} type="button" className="sub-btn" onClick={() => setAllExpected(grade)}>모두 {grade}</button>
          ))}
          <button type="button" className="sub-btn" onClick={() => setAllExpected("")}>지우기</button>
        </div>
      )}
      <ul className="sim-list">
        {pending.map((c) => (
          <li key={c.id}>
            <div>
              <strong>{c.name}</strong>
              <span>{getSemesterLabel(c.year, c.term)}, {c.credit}학점, {c.area || "영역 미정"}</span>
            </div>
            <GradePicker
              name={c.name}
              value={sim.expected[c.id] ?? ""}
              grades={GRADES}
              onChange={(grade) => setExpected(c.id, grade)}
            />
          </li>
        ))}
        {sim.extra.map((c) => (
          <li key={c.id}>
            <div>
              <strong>{c.name}</strong>
              <span>가상 과목, {c.credit}학점, {c.area || "영역 미정"}</span>
            </div>
            <div className="button-row">
              <GradePicker name={c.name} value={c.grade} grades={GRADES} onChange={(grade) => setExtraGrade(c.id, grade)} />
              <button
                type="button"
                className="delete-btn row-btn"
                aria-label={`${c.name} 가상 과목 삭제`}
                onClick={() => setSim({ ...sim, extra: sim.extra.filter((x) => x.id !== c.id) })}
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
      {adding ? (
        <CourseForm
          initial={{ ...getNowSemester(), name: "", credit: "", grade: "", area: "주전공", geArea: "" }}
          submitLabel="가상 과목 넣기"
          majorType={settings.majorType}
          onCancel={() => setAdding(false)}
          onSubmit={(course) => {
            setSim({ ...sim, extra: [...sim.extra, course] });
            setAdding(false);
          }}
        />
      ) : (
        <button type="button" className="sub-btn" onClick={() => setAdding(true)}>가상 과목 더하기</button>
      )}

      {retakable.length > 0 && (
        <>
          <h2 className="section-title">재수강하면</h2>
          <p className="hint">
            C+ 이하만 재수강할 수 있고 B+까지만 받을 수 있어요. 재수강하면 예전 성적은 평점에서 빠져요.
          </p>
          <ul className="sim-list">
            {retakable.map((c) => (
              <li key={c.id}>
                <div>
                  <strong>{c.name}</strong>
                  <span>지금 {c.grade}, {c.credit}학점</span>
                </div>
                <GradePicker
                  name={c.name}
                  value={sim.retakes[c.id] ?? ""}
                  grades={RETAKE_GRADES}
                  onChange={(grade) => setRetake(c.id, grade)}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="section-title" id="target">목표 평점</h2>
      <TargetGpa
        target={sim.target}
        remaining={sim.remaining}
        creditsLeft={creditsLeft}
        onChange={(part) => setSim({ ...sim, ...part })}
        getNeeded={(remaining, target) => getNeededAverage(after, remaining, target)}
      />

      <h2 className="section-title" id="cut">상대평가 A 인원</h2>
      <CutCalculator />
    </>
  );
}

export default SimulatorPage;
