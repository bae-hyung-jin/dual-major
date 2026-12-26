import { useState } from "react";
import { groupItems } from "../lib/curriculum";
import CurriculumEdit from "./CurriculumEdit";
import Fold from "./Fold";

// 학년·학기별 과목 목록. items에는 이수 상태(status)가 들어 있음. listKey는 접어 둔 학기를 학과마다 따로 기억하는 이름
function CurriculumList({ listKey, items, courses, view, setView, onUpdate, onDelete }) {
  const [editingId, setEditingId] = useState(null);

  const handleSave = (id, changes) => {
    const error = onUpdate(id, changes);
    if (!error) setEditingId(null);
    return error;
  };

  const renderItem = (item) => {
    if (item.id === editingId) {
      return (
        <li key={item.id}>
          <CurriculumEdit
            item={item}
            courses={courses}
            onSave={(changes) => handleSave(item.id, changes)}
            onCancel={() => setEditingId(null)}
          />
        </li>
      );
    }
    return (
      <li key={item.id} className={item.status === "이수" ? "done" : ""}>
        <div>
          <strong>{item.name}</strong>
          <span>
            {item.kind}, {item.credit}학점
            {item.subs.length > 0 && `, 대치과목: ${item.subs.join(", ")}`}
          </span>
        </div>
        <div className="button-row">
          {item.status && <span className={item.status === "이수" ? "badge" : "badge light"}>{item.status}</span>}
          <button
            type="button"
            className="sub-btn row-btn"
            aria-label={`${item.name} 교과과정표에서 수정`}
            onClick={() => setEditingId(item.id)}
          >
            수정
          </button>
          <button
            type="button"
            className="delete-btn row-btn"
            aria-label={`${item.name} 교과과정표에서 삭제`}
            onClick={() => onDelete([item])}
          >
            삭제
          </button>
        </div>
      </li>
    );
  };

  const visible = view.hideDone ? items.filter((i) => i.status !== "이수") : items;
  if (visible.length === 0 && items.length > 0) return <p className="hint">남은 과목이 없어요.</p>;

  return groupItems(visible).map((group) => (
    <Fold
      key={group.key}
      foldKey={`${listKey}:${group.key}`}
      view={view}
      setView={setView}
      title={group.label}
      side={`${group.items.length}과목`}
      level="h4"
    >
      <ul className="sim-list">{group.items.map(renderItem)}</ul>
    </Fold>
  ));
}

export default CurriculumList;
