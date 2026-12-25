import { useState } from "react";
import { groupItems, makeItem, normalizeKind } from "../lib/curriculum";
import CurriculumFields from "./CurriculumFields";

// PDF에서 읽은 과목을 교과과정표에 넣기 전에 확인하고 고치는 화면
function PdfCoursePreview({ result, onAdd, onCancel }) {
  // 못 읽은 칸이 있는 과목은 처음부터 고치는 칸을 펼쳐 둠.
  // 고치는 동안 줄이 다른 자리로 옮겨 가지 않게, 처음에 정한 값(unclear)을 그대로 씀
  const [courses, setCourses] = useState(() =>
    result.courses.map((course) => {
      const unclear = makeItem(course) === null;
      return { ...course, unclear, editing: unclear };
    }),
  );
  const [isDouble, setIsDouble] = useState(false);

  const change = (id, part) => setCourses(courses.map((c) => (c.id === id ? { ...c, ...part } : c)));
  const remove = (id) => setCourses(courses.filter((c) => c.id !== id));

  // 복수전공 학과의 표에도 "전필"이라고 적혀 있어서, 넣을 때 "복필"로 바꿈
  const items = courses.map((c) => makeItem({ ...c, kind: normalizeKind(c.kind, isDouble) })).filter(Boolean);
  const leftOut = courses.length - items.length;

  const unclear = courses.filter((c) => c.unclear);
  const groups = groupItems(courses.filter((c) => !c.unclear));

  const renderCourse = (course) => (
    <li key={course.id}>
      {course.editing ? (
        <div className="course-form">
          <CurriculumFields name={course.name || "이름 없는 과목"} value={course} onChange={(part) => change(course.id, part)} />
        </div>
      ) : (
        <div>
          <strong>{course.name}</strong>
          <span>{course.kind}, {course.credit}학점</span>
        </div>
      )}
      <div className="button-row">
        <button
          type="button"
          className="sub-btn"
          aria-label={`${course.name} ${course.editing ? "닫기" : "고치기"}`}
          onClick={() => change(course.id, { editing: !course.editing })}
        >
          {course.editing ? "닫기" : "고치기"}
        </button>
        <button type="button" className="delete-btn" aria-label={`${course.name} 빼기`} onClick={() => remove(course.id)}>
          빼기
        </button>
      </div>
    </li>
  );

  return (
    <div className="panel">
      <p className="answer">PDF에서 {courses.length}과목을 읽었어요.</p>
      <p className="hint">PDF마다 표 모양이 달라서 잘못 읽을 수 있어요. 넣기 전에 PDF와 비교해 주세요.</p>
      {result.guessed && (
        <p className="hint warn">칸을 나누는 선이 없는 표라서 학년과 학기를 글자 위치로 짐작했어요. 꼭 확인해 주세요.</p>
      )}
      {result.repeated > 0 && <p className="hint">두 번 넘게 나온 과목 {result.repeated}개는 처음 것만 남겼어요.</p>}
      {result.cut && <p className="hint warn">쪽이 너무 많아서 앞의 200쪽만 읽었어요.</p>}

      <label className="check">
        <input type="checkbox" checked={isDouble} onChange={(e) => setIsDouble(e.target.checked)} />
        복수전공 학과의 표예요
      </label>
      <div className="button-row">
        <button type="button" className="main-btn" disabled={items.length === 0} onClick={() => onAdd(items)}>
          {items.length}과목 넣기
        </button>
        <button type="button" className="sub-btn" onClick={onCancel}>취소</button>
      </div>
      {leftOut > 0 && <p className="hint warn">못 읽은 칸이 있는 {leftOut}과목은 채워야 들어가요.</p>}

      {unclear.length > 0 && (
        <>
          <h3 className="list-title">확인이 필요한 과목</h3>
          <ul className="preview">{unclear.map(renderCourse)}</ul>
        </>
      )}
      {groups.map((group) => (
        <section key={group.key}>
          <h3 className="list-title">{group.label}</h3>
          <ul className="preview">{group.items.map(renderCourse)}</ul>
        </section>
      ))}
    </div>
  );
}

export default PdfCoursePreview;
