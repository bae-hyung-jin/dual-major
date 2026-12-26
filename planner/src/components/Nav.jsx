import { useEffect, useRef, useState } from "react";
import { jumpTo } from "../lib/jump";
import { PAGES } from "../lib/pages";

// 2뎁스 메뉴. 1뎁스는 화면, 2뎁스는 그 화면 안의 자리.
// 마우스는 올리면 펼쳐지고, 폰과 키보드는 지금 화면의 메뉴를 한 번 더 누르면 펼쳐짐
function Nav({ page, onMove }) {
  const [openId, setOpenId] = useState(null);
  const nav = useRef(null);

  // 펼친 채로 메뉴 밖을 누르면 닫음
  useEffect(() => {
    if (!openId) return undefined;
    const handleOutside = (event) => {
      if (!nav.current.contains(event.target)) setOpenId(null);
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [openId]);

  const handleMenu = (id) => {
    if (id === page) return setOpenId(openId === id ? null : id);
    onMove(id);
    setOpenId(null);
  };

  const handleSection = (id, sectionId) => {
    onMove(id);
    setOpenId(null);
    jumpTo(sectionId);
  };

  const handleKey = (event, id) => {
    if (event.key === "Escape") setOpenId(null);
    if (event.key === "ArrowDown" && openId !== id) {
      event.preventDefault(); // 화면이 같이 내려가지 않게
      setOpenId(id);
    }
  };

  return (
    <nav className="Nav" ref={nav}>
      {PAGES.map(({ id, label, sections }) => (
        <div
          key={id}
          className="menu"
          onPointerEnter={(e) => e.pointerType === "mouse" && setOpenId(id)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setOpenId(null)}
          onKeyDown={(e) => handleKey(e, id)}
          onBlur={(e) => {
            // Tab으로 펼친 메뉴를 벗어나면 닫음. 다른 메뉴가 펼쳐져 있으면 그 하위 메뉴를 누르는 중이라 그대로 둠
            const isLeaving = e.relatedTarget && !e.currentTarget.contains(e.relatedTarget);
            if (isLeaving && openId === id) setOpenId(null);
          }}
        >
          <button
            type="button"
            className={page === id ? "active" : ""}
            aria-current={page === id ? "page" : undefined}
            aria-expanded={openId === id}
            onClick={() => handleMenu(id)}
          >
            {label}
          </button>
          {openId === id && (
            <ul className="submenu">
              {sections.map((section) => (
                <li key={section.id}>
                  <button type="button" onClick={() => handleSection(id, section.id)}>{section.label}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );
}

export default Nav;
