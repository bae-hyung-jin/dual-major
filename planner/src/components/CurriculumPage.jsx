import { MULTIMEDIA_CURRICULUM } from "../data/presets";
import { getItemStatus, groupItems, makeItem } from "../lib/curriculum";
import CurriculumForm from "./CurriculumForm";
import CurriculumPaste from "./CurriculumPaste";
import CurriculumSummary from "./CurriculumSummary";
import PdfPanel from "./PdfPanel";

// 교과과정표: 학년·학기별 과목과, 그중 내가 들은 과목 표시
function CurriculumPage({ courses, items, setItems, onAddItems, settings, onApplyGuide }) {
  // 과목마다 이수 상태를 한 번만 계산해서 아래에서 같이 씀
  const withStatus = items.map((item) => ({ ...item, status: getItemStatus(item, courses) }));
  const done = withStatus.filter((i) => i.status === "이수");

  return (
    <>
      <h2 className="section-title">PDF로 넣기</h2>
      <PdfPanel settings={settings} onApplyGuide={onApplyGuide} onAddItems={onAddItems} />

      <h2 className="section-title">교과과정표</h2>
      {items.length === 0 ? (
        <div className="empty">
          <p>학과 교과과정표를 넣으면 들은 과목과 남은 필수 과목이 표시돼요.</p>
          <button
            type="button"
            className="main-btn"
            onClick={() => onAddItems(MULTIMEDIA_CURRICULUM.map((raw) => makeItem(raw)))}
          >
            멀티미디어전공 3·4학년 예시 넣기
          </button>
          <p className="hint">예시는 2022 교육과정을 정리한 표예요. 학교 교과과정표와 비교해 주세요.</p>
        </div>
      ) : (
        <>
          <p>
            {items.length}과목 중 {done.length}과목을 들었어요.
          </p>
          <CurriculumSummary items={withStatus} courses={courses} settings={settings} />
          {groupItems(withStatus).map((group) => (
            <section key={group.key}>
              <div className="semester-title">
                <h3>{group.label}</h3>
              </div>
              <ul className="sim-list">
                {group.items.map((item) => (
                  <li key={item.id} className={item.status === "이수" ? "done" : ""}>
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.kind}, {item.credit}학점</span>
                    </div>
                    <div className="button-row">
                      {item.status && (
                        <span className={item.status === "이수" ? "badge" : "badge light"}>{item.status}</span>
                      )}
                      <button
                        type="button"
                        className="delete-btn"
                        aria-label={`${item.name} 교과과정표에서 삭제`}
                        onClick={() => setItems(items.filter((i) => i.id !== item.id))}
                      >
                        삭제
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
      <CurriculumPaste onAdd={onAddItems} />
      <CurriculumForm onAdd={(item) => onAddItems([item])} />
    </>
  );
}

export default CurriculumPage;
