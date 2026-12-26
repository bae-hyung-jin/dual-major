import { useState } from "react";
import { editItem, getItemStatus, KINDS, splitByMajor } from "../lib/curriculum";
import { jumpTo } from "../lib/jump";
import { SHOWS } from "../lib/view";
import AddBox from "./AddBox";
import CurriculumAdd from "./CurriculumAdd";
import CurriculumList from "./CurriculumList";
import CurriculumSummary from "./CurriculumSummary";
import MajorCurriculum from "./MajorCurriculum";

// 교과과정표: 과목 넣는 방법은 상자 하나에 모여 있고, 그 아래에 남은 전공과 학과별 과목이 나옴
function CurriculumPage({
  courses, items, setItems, onAddItems, settings, onApplyGuide, onMove, received, receiveCount, onImportDone,
  loadingMajors = [], onAutoFetch, view, setView,
}) {
  // 과목마다 이수 상태를 한 번만 계산해서 아래에서 같이 씀
  const withStatus = items.map((item) => ({ ...item, status: getItemStatus(item, courses) }));
  const { sections, others, hidden } = splitByMajor(withStatus, settings);
  const shown = withStatus.filter((i) => !hidden.includes(i));
  const hiddenMajors = [...new Set(hidden.map((i) => i.major))].join(", ");
  const emptyCount = sections.filter((s) => s.items.length === 0).length;

  const [isOpen, setIsOpen] = useState(shown.length === 0);
  const [message, setMessage] = useState(""); // 방금 넣은 결과
  const [pickedTab, setPickedTab] = useState("");
  // 과목이 없거나 북마크로 표가 도착했으면 접을 수 없게 펼쳐 둠
  const mustOpen = shown.length === 0 || received !== undefined;

  const addTable = (incoming, text) => {
    onAddItems(incoming);
    setPickedTab(KINDS[incoming[0]?.kind] ?? ""); // 방금 넣은 학과가 보이게
    setMessage(text);
    // 아직 과목이 없는 학과가 더 있으면 이어서 넣을 수 있게 펼쳐 둠
    setIsOpen(emptyCount > 1);
    window.scrollTo(0, 0);
  };

  // 고친 과목을 저장함. 못 고치면 이유를 돌려주고, 고치는 칸이 그 글을 보여 줌
  const updateItem = (id, changes) => {
    const { items: next, error } = editItem(items, id, changes, settings);
    if (error) return error;
    setItems(next);
    return "";
  };

  const deleteItems = (targets) => {
    const ids = new Set(targets.map((i) => i.id));
    setItems(items.filter((i) => !ids.has(i.id)));
  };

  // 과목 목록들이 똑같이 받는 것
  const listProps = { courses, view, setView, onUpdate: updateItem, onDelete: deleteItems };
  // 학과가 둘이면 한 번에 하나씩 보여 줌. "그 밖의 과목"도 있으면 같이 고름
  const tabs = [...sections.map(({ area }) => area), ...(others.length > 0 ? ["그 밖의 과목"] : [])];
  const tab = tabs.includes(pickedTab) ? pickedTab : tabs[0];
  const countLeft = (list, show) => list.filter(SHOWS[show].test).length;
  const tabItems = sections.find((s) => s.area === tab)?.items ?? others;

  const filter = tabItems.length > 0 && (
    <div className="tabs" role="group" aria-label="볼 과목">
      {Object.entries(SHOWS).map(([id, { label }]) => (
        <button
          key={id}
          type="button"
          className={view.show === id ? "active" : ""}
          aria-pressed={view.show === id}
          onClick={() => setView({ ...view, show: id })}
        >
          {label} {countLeft(tabItems, id)}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {message && <p className="notice plain" role="status">{message}</p>}
      {sections.length === 0 && (
        <div className="notice undo plain">
          <span>학과를 고르면 그 학과에 맞춰 보여 줘요.</span>
          <button type="button" className="main-btn" onClick={() => onMove("settings")}>학과 고르기</button>
        </div>
      )}

      <AddBox
        title="과목 넣기"
        moreTitle="과목 더 넣기"
        isOpen={isOpen || mustOpen}
        onToggle={mustOpen ? null : () => setIsOpen(!isOpen)}
      >
        <CurriculumAdd
          // 표가 도착하면 key가 바뀌어서, 받은 표로 처음부터 다시 그려짐
          key={receiveCount}
          settings={settings}
          sections={sections}
          received={received}
          loadingMajors={loadingMajors}
          onAutoFetch={onAutoFetch}
          onAddTable={addTable}
          onAddOne={(item) => {
            onAddItems([item]);
            setIsOpen(true);
          }}
          onApplyGuide={onApplyGuide}
          onImportDone={(text) => {
            if (text) setMessage(text);
            onImportDone();
          }}
        />
      </AddBox>

      {shown.length > 0 && (
        <>
          <CurriculumSummary items={shown} courses={courses} settings={settings} />
          <div id="list">
            {tabs.length > 1 && (
              <div className="major-tabs" role="group" aria-label="볼 학과">
                {tabs.map((name) => {
                  const list = sections.find((s) => s.area === name)?.items ?? others;
                  return (
                    <button
                      key={name}
                      type="button"
                      className={name === tab ? "active" : ""}
                      aria-pressed={name === tab}
                      onClick={() => setPickedTab(name)}
                    >
                      {name} <span>{list.length > 0 ? `${list.filter((i) => i.status === "이수").length}/${list.length}` : "표 없음"}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {sections.filter(({ area }) => area === tab).map(({ area, name, items: list }) => (
              <MajorCurriculum
                key={area}
                area={area}
                name={name}
                items={list}
                year={settings.guide.year}
                isLoading={loadingMajors.includes(name)}
                onAutoFetch={onAutoFetch ? () => onAutoFetch(area, name) : null}
                onOpenAdd={() => {
                  setIsOpen(true);
                  jumpTo("add");
                }}
                filter={filter}
                {...listProps}
              />
            ))}
            {tab === "그 밖의 과목" && (
              <section>
                {sections.length > 0 && <h3 className="major-title">그 밖의 과목</h3>}
                <p>
                  {others.length}과목 중 {others.filter((i) => i.status === "이수").length}과목을 들었어요.
                </p>
                {filter}
                <CurriculumList listKey="그 밖" items={others} {...listProps} />
              </section>
            )}
          </div>
        </>
      )}
      {hidden.length > 0 && (
        <div className="notice undo plain">
          <span>지금 설정에 없는 학과의 {hidden.length}과목은 숨겼어요: {hiddenMajors}</span>
          <button type="button" className="delete-btn" onClick={() => deleteItems(hidden)}>숨긴 과목 지우기</button>
        </div>
      )}
    </>
  );
}

export default CurriculumPage;
