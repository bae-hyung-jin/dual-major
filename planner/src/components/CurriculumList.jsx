import { groupItems } from "../lib/curriculum";

// 학년·학기별 과목 목록. items에는 이수 상태(status)가 들어 있음
function CurriculumList({ items, onDelete }) {
  return groupItems(items).map((group) => (
    <section key={group.key}>
      <div className="semester-title">
        <h4>{group.label}</h4>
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
                onClick={() => onDelete([item])}
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  ));
}

export default CurriculumList;
