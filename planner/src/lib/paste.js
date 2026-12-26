// 화면 아무 데서나 Ctrl+V를 누르거나 "붙여 넣기" 버튼을 눌렀을 때, 복사해 둔 내용을 받는 곳

const BUTTON_EVENT = "seowon-credit:paste";

const isTyping = (target) => Boolean(target?.closest?.("input, textarea, select"));

// onPaste({ text, html })를 부름. 정리 함수를 돌려줌
export function listenForPaste(onPaste) {
  const handlePaste = (event) => {
    if (isTyping(event.target)) return; // 입력칸에 붙여 넣는 것은 그대로 둠
    const text = event.clipboardData?.getData("text/plain") ?? "";
    if (!text.trim()) return;
    event.preventDefault();
    onPaste({ text, html: event.clipboardData.getData("text/html") });
  };
  const handleButton = (event) => onPaste(event.detail);

  document.addEventListener("paste", handlePaste);
  window.addEventListener(BUTTON_EVENT, handleButton);
  return () => {
    document.removeEventListener("paste", handlePaste);
    window.removeEventListener(BUTTON_EVENT, handleButton);
  };
}

const readType = async (item, type) => (item.types.includes(type) ? (await item.getType(type)).text() : "");

// 버튼으로 붙여 넣기. 브라우저가 막으면 false (그때는 Ctrl+V를 누르게 안내함)
export async function pasteFromClipboard() {
  try {
    const [item] = await navigator.clipboard.read();
    const text = await readType(item, "text/plain");
    const html = await readType(item, "text/html");
    window.dispatchEvent(new CustomEvent(BUTTON_EVENT, { detail: { text, html } }));
    return true;
  } catch {
    return false;
  }
}
