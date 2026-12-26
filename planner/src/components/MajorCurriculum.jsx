import { getCurriculumPage } from "../data/curriculumPages";
import { findCurriculum } from "../data/presets";
import { makeItem } from "../lib/curriculum";
import CurriculumList from "./CurriculumList";

// 설정에서 고른 학과 하나의 교과과정표. 과목이 없으면 어디서 가져오면 되는지 알려 줌
function MajorCurriculum({ area, name, year, items, onAdd, onDelete }) {
  const page = getCurriculumPage(name);
  const ready = findCurriculum(name, year); // 앱에 들어 있는 표. 없으면 null
  const done = items.filter((i) => i.status === "이수").length;
  const pageLink = page && <a href={page} target="_blank" rel="noreferrer">학과 홈페이지의 교과과정표</a>;

  return (
    <section>
      <h3 className="major-title">
        <span>{area}</span> {name}
      </h3>
      {items.length === 0 ? (
        <div className="panel">
          <p className="answer">{ready ? `${ready.label}가 앱에 있어요.` : "이 학과의 과목은 아직 앱에 없어요."}</p>
          {ready && (
            <>
              <button
                type="button"
                className="main-btn"
                onClick={() => onAdd(ready.items.map((raw) => makeItem(raw, area === "복수전공")))}
              >
                {ready.label} 넣기
              </button>
              <p className="hint">{ready.note}</p>
            </>
          )}
          <p>
            {pageLink ? (
              <>{pageLink}를 열고 위의 &ldquo;한 번에 가져오기&rdquo; 북마크를 누르면 돼요. 북마크를 못 쓰면 표를 복사해서 아래 &ldquo;표 붙여 넣기&rdquo;에, PDF면 </>
            ) : (
              "학과 홈페이지나 학과 사무실의 교과과정표를 구해서, 표는 “표 붙여 넣기”에, PDF면 "
            )}
            &ldquo;PDF로 넣기&rdquo;에 넣어 주세요.
          </p>
        </div>
      ) : (
        <>
          <p>
            {items.length}과목 중 {done}과목을 들었어요.{pageLink && <> 빠진 과목이 있는지 {pageLink}와 비교해 주세요.</>}
          </p>
          <CurriculumList items={items} onDelete={onDelete} />
        </>
      )}
    </section>
  );
}

export default MajorCurriculum;
