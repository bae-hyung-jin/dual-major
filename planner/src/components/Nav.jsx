const PAGES = [
  { id: "home", label: "메인" },
  { id: "grades", label: "평점 계산" },
  { id: "requirements", label: "졸업 요건" },
  { id: "simulator", label: "시뮬레이터" },
  { id: "curriculum", label: "교과과정표" },
  { id: "settings", label: "설정" },
];

function Nav({ page, onMove }) {
  return (
    <nav className="Nav">
      {PAGES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          className={page === id ? "active" : ""}
          aria-current={page === id ? "page" : undefined}
          onClick={() => onMove(id)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

export default Nav;
