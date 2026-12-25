import { PAGES } from "../lib/pages";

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
