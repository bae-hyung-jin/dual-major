import { getItemStatus, splitByMajor } from "../lib/curriculum";
import CurriculumForm from "./CurriculumForm";
import CurriculumImport from "./CurriculumImport";
import CurriculumList from "./CurriculumList";
import CurriculumPaste from "./CurriculumPaste";
import CurriculumSummary from "./CurriculumSummary";
import MajorCurriculum from "./MajorCurriculum";
import PdfPanel from "./PdfPanel";

// 교과과정표: 설정에서 고른 학과마다 학년·학기별 과목과, 그중 내가 들은 과목 표시
function CurriculumPage({
  courses, items, setItems, onAddItems, settings, onApplyGuide, onMove, received, receiveCount, onImportDone,
}) {
  // 과목마다 이수 상태를 한 번만 계산해서 아래에서 같이 씀
  const withStatus = items.map((item) => ({ ...item, status: getItemStatus(item, courses) }));
  const { sections, others, hidden } = splitByMajor(withStatus, settings);
  const shown = withStatus.filter((i) => !hidden.includes(i));
  const hiddenMajors = [...new Set(hidden.map((i) => i.major))].join(", ");

  const deleteItems = (targets) => {
    const ids = new Set(targets.map((i) => i.id));
    setItems(items.filter((i) => !ids.has(i.id)));
  };

  return (
    <>
      <h2 className="section-title">내 교과과정표</h2>
      <CurriculumImport
        // 표가 도착하면 key가 바뀌어서, 받은 표로 처음부터 다시 그려짐
        key={receiveCount}
        settings={settings}
        received={received}
        onAdd={onAddItems}
        onDone={onImportDone}
      />
      {sections.length === 0 && (
        <div className="notice undo plain">
          <span>설정에서 학과를 고르면 그 학과에 맞춰 보여 줘요.</span>
          <button type="button" className="main-btn" onClick={() => onMove("settings")}>학과 고르기</button>
        </div>
      )}
      {shown.length > 0 && <CurriculumSummary items={shown} courses={courses} settings={settings} />}
      {sections.map(({ area, name, items: list }) => (
        <MajorCurriculum
          key={area}
          area={area}
          name={name}
          year={settings.guide.year}
          items={list}
          onAdd={onAddItems}
          onDelete={deleteItems}
        />
      ))}
      {others.length > 0 && (
        <section>
          {sections.length > 0 && <h3 className="major-title">그 밖의 과목</h3>}
          <p>
            {others.length}과목 중 {others.filter((i) => i.status === "이수").length}과목을 들었어요.
          </p>
          <CurriculumList items={others} onDelete={deleteItems} />
        </section>
      )}
      {hidden.length > 0 && (
        <div className="notice undo plain">
          <span>지금 설정에 없는 학과의 {hidden.length}과목은 숨겼어요: {hiddenMajors}</span>
          <button type="button" className="delete-btn" onClick={() => deleteItems(hidden)}>숨긴 과목 지우기</button>
        </div>
      )}

      <h2 className="section-title">PDF로 넣기</h2>
      <PdfPanel settings={settings} onApplyGuide={onApplyGuide} onAddItems={onAddItems} />
      <CurriculumPaste settings={settings} onAdd={onAddItems} />
      <CurriculumForm onAdd={(item) => onAddItems([item])} />
    </>
  );
}

export default CurriculumPage;
