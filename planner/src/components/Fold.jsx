import { isFolded, toggleFold } from "../lib/view";

// 제목을 누르면 아래 내용을 숨기고, 다시 누르면 펼침. 접어 둔 것은 view에 저장돼서 다시 와도 그대로임
function Fold({ foldKey, view, setView, title, side, level: Title = "h3", children }) {
  const folded = isFolded(view, foldKey);

  return (
    <section>
      <div className="semester-title">
        <Title>
          <button
            type="button"
            className={folded ? "fold-btn folded" : "fold-btn"}
            aria-expanded={!folded}
            onClick={() => setView(toggleFold(view, foldKey))}
          >
            {title}
          </button>
        </Title>
        {side && <span>{side}</span>}
      </div>
      <div hidden={folded}>{children}</div>
    </section>
  );
}

export default Fold;
