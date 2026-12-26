import CurriculumList from "./CurriculumList";

// 설정에서 고른 학과 하나의 교과과정표
function MajorCurriculum({ area, name, items, courses, onUpdate, onDelete }) {
  const done = items.filter((i) => i.status === "이수").length;

  return (
    <section>
      <h3 className="major-title">
        <span>{area}</span> {name}
      </h3>
      <p>{items.length > 0 ? `${items.length}과목 중 ${done}과목을 들었어요.` : "아직 넣은 과목이 없어요."}</p>
      <CurriculumList items={items} courses={courses} onUpdate={onUpdate} onDelete={onDelete} />
    </section>
  );
}

export default MajorCurriculum;
