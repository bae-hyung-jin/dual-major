import { useCallback, useEffect, useRef, useState } from "react";
import { isBookmarkHash } from "./bookmarklet";
import { readPlace } from "./pages";

// 지금 화면을 갖고 있는 훅. 화면을 옮길 때마다 브라우저 방문 기록에도 남겨서
// 브라우저의 뒤로 가기를 눌러도 사이트 밖으로 나가지 않고 앞 화면으로 돌아감
export function usePage() {
  const [place, setPlace] = useState(() => readPlace(window.history.state));
  const current = useRef(place.page);

  const show = useCallback((next) => {
    current.current = next.page;
    setPlace(next);
  }, []);

  useEffect(() => {
    const handlePop = (event) => {
      // 북마크가 이 탭으로 돌아오면 주소에 #만 붙음 → #을 지우고 보던 화면에 그대로 있음
      if (isBookmarkHash(window.location.hash)) {
        const { pathname, search } = window.location;
        window.history.replaceState({ page: current.current, from: null }, "", pathname + search);
        return;
      }
      show(readPlace(event.state));
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [show]);

  const move = useCallback(
    (page) => {
      if (page === current.current) return; // 같은 메뉴를 또 눌러도 기록이 쌓이지 않게
      const next = { page, from: current.current };
      window.history.pushState(next, "");
      show(next);
      window.scrollTo(0, 0); // 아래쪽 버튼으로 넘어와도 새 화면은 맨 위부터
    },
    [show],
  );

  // 앞 화면이 있으면 뒤로 가기와 똑같이, 없으면 메인으로
  const back = () => (place.from ? window.history.back() : move("home"));

  return { page: place.page, from: place.from, move, back };
}
