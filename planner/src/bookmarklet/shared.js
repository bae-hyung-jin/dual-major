// 북마크들(collect.js, curriculum.js, extra.js)이 같이 쓰는 코드. 북마크를 만들 때 "__SHARED__" 자리에 들어감.
// 그 자리에는 앱 주소 appUrl이 있음. 여기도 주석은 한 줄을 통째로 써야 함
/* oxlint-disable no-unused-vars */

// ---------- 화면 오른쪽 위의 안내 상자 ----------

// 두 번 누르면 앞서 만든 상자를 지우고 새로 시작함
document.getElementById("seowon-credit-box")?.remove();
const host = document.createElement("div");
host.id = "seowon-credit-box";
// 섀도 DOM: 학교 페이지의 CSS가 상자 모양을 바꾸지 못하게 막아 줌
const root = host.attachShadow({ mode: "open" });
const style = document.createElement("style");
style.textContent = `
  .box { position: fixed; top: 20px; right: 20px; z-index: 2147483647; width: 320px; padding: 20px;
    border-radius: 12px; background: #fff; color: #333; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
    font: 16px/1.5 system-ui, sans-serif; word-break: keep-all; }
  p { margin: 0 0 12px; white-space: pre-line; }
  button { margin: 0 8px 8px 0; padding: 8px 14px; border: 1px solid #333; border-radius: 8px;
    background: #333; color: #fff; font: inherit; cursor: pointer; }
  button.sub { background: #fff; color: #333; border-color: #ddd; }
`;
const box = document.createElement("div");
box.className = "box";
box.setAttribute("role", "status");
root.append(style, box);
document.body.append(host);

// 글과 버튼을 바꿔 그림. buttons = [[버튼 글자, 눌렀을 때 할 일], ...]
const show = (text, buttons = []) => {
  const message = document.createElement("p");
  message.textContent = text;
  const items = [...buttons, ["닫기", () => host.remove()]].map(([label, onClick], i) => {
    const button = document.createElement("button");
    button.textContent = label;
    if (i > 0 || buttons.length === 0) button.className = "sub";
    button.addEventListener("click", onClick);
    return button;
  });
  box.replaceChildren(message, ...items);
};

// ---------- 학점계산기로 보내기 ----------

// summary = 상자에 보여 줄 글, message = 학점계산기에 보낼 것, copyText = 자동으로 못 보낼 때 복사할 글.
// copyText가 없으면 summary에 적힌 숫자를 사람이 직접 옮겨 적음
const sendToApp = ({ summary, hash, message, copyText }) => {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      show("복사했어요. 학점계산기의 붙여 넣는 칸에 넣어 주세요.");
    } catch {
      show("복사가 막혔어요. 이 화면을 한 번 누르고 다시 해 주세요.", [["복사하기", copy]]);
    }
  };

  const copyButton = copyText ? [["복사하기", copy]] : [];

  // 학점계산기를 HTML 파일로 열어서 쓰면 주소가 없어서 보낼 수 없음 → 복사로 옮김
  if (!appUrl) {
    show(summary, copyButton);
    return;
  }

  const appOrigin = new URL(appUrl).origin;
  const send = () => {
    // 이름을 붙여서 열면, 학점계산기가 열어 준 학교 탭에서는 새 탭 대신 그 학점계산기 탭으로 돌아감.
    // 돌아갈 탭을 못 찾으면 새로 열고, 그다음부터는 그 탭을 다시 씀
    const app = window.open(appUrl + hash, "seowon-credit");
    if (!app) {
      show(`${summary}\n아래 버튼을 누르면 학점계산기가 열려요.`, [["학점계산기로 보내기", send], ...copyButton]);
      return;
    }

    show(`${summary}\n학점계산기로 보내고 있어요.`);
    // 이미 열려 있던 탭은 "준비됐어요"를 다시 말하지 않으니, 받았다고 할 때까지 조금씩 쉬면서 보냄.
    // 받는 주소를 정해 둬서 다른 사이트는 받을 수 없음
    const post = () => app.postMessage(message, appOrigin);
    const repeat = setInterval(post, 500);
    const stop = () => {
      clearInterval(repeat);
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
    const timer = setTimeout(() => {
      stop();
      const next = copyText ? "복사해서 붙여 넣어 주세요." : "위 숫자를 학점계산기에 직접 넣어 주세요.";
      show(`${summary}\n학점계산기와 연결되지 않았어요. ${next}`, copyButton);
    }, 15000);

    // 우리가 보낸 탭인지(source)와 학점계산기 주소인지(origin)를 둘 다 확인함
    const onMessage = (event) => {
      if (event.source !== app || event.origin !== appOrigin) return;
      if (event.data?.type === "seowon-credit:ready") post();
      if (event.data?.type === "seowon-credit:received") {
        stop();
        show(`${summary}\n학점계산기로 보냈어요. 학점계산기 탭에서 확인해 주세요.`);
      }
    };
    window.addEventListener("message", onMessage);
  };
  send();
};
