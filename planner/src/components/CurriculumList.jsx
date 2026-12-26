import { useState } from "react";
import { groupItems, isMust } from "../lib/curriculum";
import { SHOWS } from "../lib/view";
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
            onDelete={() => onDelete([item])}
          />
        </li>
      );
    }
    return (
      <li key={item.id} className={item.status === "이수" ? "done" : ""}>
        <div>
          <strong>{item.name}</strong>
          <span>
            <b className={isMust(item) ? "must" : ""}>{item.kind}</b>, {item.credit}학점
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
        </div>
      </li>
    );
  };

  const visible = items.filter((i) => SHOWS[view.show].test(i));
  if (visible.length === 0 && items.length > 0) return <p className="hint">{SHOWS[view.show].empty}</p>;

  // 학년마다 한 줄. PC에서는 교과과정표처럼 1학기는 왼쪽, 2학기는 오른쪽에 둠
  const groups = groupItems(visible);
  const grades = [...new Set(groups.map((g) => g.key.split("-")[0]))];

  return grades.map((grade) => (
    <div key={grade} className="terms">
      {groups.filter((g) => g.key.split("-")[0] === grade).map((group) => (
        <div key={group.key} className={`term-${group.key.split("-")[1]}`}>
          <Fold
            foldKey={`${listKey}:${group.key}`}
            view={view}
            setView={setView}
            title={group.label}
            side={`${group.items.length}과목`}
            level="h4"
          >
            <ul className="sim-list">{group.items.map(renderItem)}</ul>
          </Fold>
        </div>
      ))}
    </div>
  ));
}

export default CurriculumList;
