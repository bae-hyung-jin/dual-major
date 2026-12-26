import { getCurriculumPage } from "../data/curriculumPages";
import { findCurriculum } from "../data/presets";
import CurriculumList from "./CurriculumList";

// 설정에서 고른 학과 하나의 교과과정표
function MajorCurriculum({ area, name, items, year, isLoading = false, onAutoFetch, onOpenAdd, filter, ...listProps }) {
  const done = items.filter((i) => i.status === "이수").length;
  // 앱에 들어 있던 표만 보고 있으면 그 표가 어디까지인지 알려 줌
  const ready = findCurriculum(name, year);
  const isReady = ready && items.length > 0 && items.every((i) => ready.items.some((raw) => raw.name === i.name));
  const hasPage = Boolean(getCurriculumPage(name));

  return (
    <section>
      <h3 className="major-title">
        <span>{area}</span> {name}
      </h3>
      {items.length > 0 ? (
        <>
          <p>{items.length}과목 중 {done}과목을 들었어요.</p>
          {isReady && <p className="hint">{ready.note}</p>}
        </>
      ) : (
        <div className="notice undo plain">
          <span>
            {isLoading
              ? "학교 홈페이지에서 교과과정표를 자동으로 가져오고 있어요..."
              : "아직 과목이 없어요. 학과 홈페이지의 표를 가져오면 여기에 나와요."}
          </span>
          <div className="button-row">
            {hasPage && onAutoFetch && (
              <button type="button" className="main-btn" disabled={isLoading} onClick={onAutoFetch}>
                {isLoading ? "가져오는 중..." : "자동 가져오기"}
              </button>
            )}
            <button type="button" className={hasPage && onAutoFetch ? "sub-btn" : "main-btn"} onClick={onOpenAdd}>
              직접 넣기
            </button>
          </div>
        </div>
      )}
      {filter}
      <CurriculumList listKey={area} items={items} {...listProps} />
    </section>
  );
}

export default MajorCurriculum;
