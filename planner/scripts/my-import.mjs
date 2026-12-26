// 내 PC에서 쓰는 가져오기. 크롬 창에서 학교에 로그인만 하면 성적과 비교과를 알아서 읽어 클립보드에 복사함.
//
//   planner 폴더의 my-import.bat을 두 번 누르거나: node scripts/my-import.mjs
//
// - 아이디와 비밀번호는 크롬 창의 학교 화면에 직접 입력함. 이 프로그램은 입력칸을 읽지 않음
// - 임시 크롬 창을 따로 열고, 끝나면 그 창의 로그인 정보와 쿠키를 지움
// - 읽은 것은 파일로 남기지 않고, 이름과 학번은 처음부터 고르지 않음
// - 교과과정표는 학교가 자동으로 읽지 말라고 적어 둔 페이지(robots.txt)라 여기서 읽지 않음
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

const APP_URL = "https://seowon-credit-planner.vercel.app/";
const PORTAL = "https://info.seowon.ac.kr";
const SEMS = "https://semsplus.seowon.ac.kr";
const SEMS_EXTRA = "/client/certi/myCertiSta/myNcrCerti/mainView.do"; // 비교과 졸업인증 화면
const WAIT_MINUTES = 10;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const readPart = (name) => readFileSync(new URL(`../src/bookmarklet/${name}.js`, import.meta.url), "utf8");

// ---------- 학교 화면에서 실행할 코드 ----------

// 북마크와 같은 코드를 쓰되, 안내 상자와 "학점계산기로 보내기" 대신 결과를 돌려받음
export const makeReader = (source, name) => `(async () => {
  let payload = null;
  let note = "";
  const show = (text) => { note = text; };
  const sendToApp = ({ message }) => { payload = message.payload; };
  ${source}
  await ${name}();
  return { payload, note };
})()`;

const LOOK = `(() => ({
  origin: location.origin,
  path: location.pathname,
  page: performance.timeOrigin,
  isReady: document.readyState === "complete",
  hasLoginForm: [...document.querySelectorAll("input[type=password]")].some((input) => input.offsetParent !== null),
  hasLogout: [...document.querySelectorAll("a, button")].some(
    (item) => item.offsetParent !== null && /로그아웃|logout/i.test(item.textContent + item.title),
  ),
}))()`;

// ---------- 크롬과 이야기하기 ----------

// 탭 하나에서 코드를 실행하고 결과를 받음. 화면이 넘어가거나 막히면 오류
function runInTab(tab, expression, timeout) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(tab.webSocketDebuggerUrl);
    const finish = (action, value) => {
      clearTimeout(timer);
      socket.close();
      action(value);
    };
    const timer = setTimeout(() => finish(reject, new Error("시간이 다 됐어요")), timeout);
    socket.onopen = () => socket.send(JSON.stringify({
      id: 1, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true },
    }));
    socket.onmessage = (event) => {
      const { id, result, error } = JSON.parse(event.data);
      if (id !== 1) return;
      const problem = error?.message ?? result.exceptionDetails?.text;
      if (problem) finish(reject, new Error(problem));
      else finish(resolve, result.result.value);
    };
    socket.onerror = () => finish(reject, new Error("크롬과 연결이 끊겼어요"));
    socket.onclose = () => finish(reject, new Error("화면이 닫혔어요"));
  });
}

const getTabs = async (port) => {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`);
  return (await response.json()).filter((tab) => tab.type === "page" && tab.webSocketDebuggerUrl);
};

// 열린 탭들을 지켜보다가, 로그인된 학교 화면이 보이면 읽음.
// 결과: { grades, extra }. 못 읽은 것은 null
export async function collect({ port, readers, log, isStopped, pause = 1500 }) {
  const found = { grades: null, extra: null };
  const tried = new Map(); // 화면마다 마지막으로 해 본 시각. 같은 화면에서는 30초 쉬고 다시 함
  const canTry = (look) => Date.now() - (tried.get(look.page) ?? 0) > 30_000;
  let moves = 0; // 비교과 화면으로 옮긴 횟수. 로그인하는 사람을 방해하지 않게 세 번까지만
  const firstSeen = new Map();
  const deadline = Date.now() + WAIT_MINUTES * 60_000;

  const readGrades = async (tab, look) => {
    if (look.hasLoginForm || look.path.startsWith("/por/ln") || look.path === "/" || !canTry(look)) return;
    tried.set(look.page, Date.now());
    log("포털에 로그인됐어요. 성적을 읽는 중이에요.");
    const { payload, note } = await runInTab(tab, readers.grades, 180_000);
    if (!payload) {
      log(note);
      return;
    }
    found.grades = payload;
    log(`성적: ${payload.dsSgra211.length}과목을 읽었어요.`);
    if (payload.failed.length > 0) log(`읽지 못한 학기: ${payload.failed.join(", ")}`);
  };

  const readExtra = async (tab, look) => {
    if (look.path === SEMS_EXTRA && !look.hasLoginForm) {
      const { payload } = await runInTab(tab, readers.extra, 10_000);
      if (!payload) return; // 숫자가 아직 안 나왔으면 다음 번에 다시 봄
      if (!firstSeen.has(look.page)) firstSeen.set(look.page, Date.now());
      // 세 영역과 CUKI가 다 나올 때까지 조금 기다림
      if (payload.items.length < 4 && Date.now() - firstSeen.get(look.page) < 10_000) return;
      found.extra = payload;
      log(`비교과: ${payload.items.length}가지를 읽었어요.`);
    } else if (look.hasLogout && !look.hasLoginForm && moves < 3 && canTry(look)) {
      tried.set(look.page, Date.now());
      moves += 1;
      log("SEMS+에 로그인됐어요. 비교과 졸업인증 화면으로 가요.");
      await runInTab(tab, `void (location.href = ${JSON.stringify(SEMS + SEMS_EXTRA)})`, 5000);
    }
  };

  while (!(found.grades && found.extra) && !isStopped() && Date.now() < deadline) {
    let tabs;
    try {
      tabs = await getTabs(port);
    } catch {
      break; // 크롬 창을 닫음
    }
    if (tabs.length === 0) break;
    for (const tab of tabs) {
      try {
        const isPortal = !found.grades && tab.url.startsWith(`${PORTAL}/`);
        const isSems = !found.extra && tab.url.startsWith(`${SEMS}/`);
        if (!isPortal && !isSems) continue;
        const look = await runInTab(tab, LOOK, 5000);
        if (!look.isReady) continue;
        if (isPortal && look.origin === PORTAL) await readGrades(tab, look);
        if (isSems && look.origin === SEMS) await readExtra(tab, look);
      } catch {
        // 화면이 넘어가는 중이거나 학교 알림창이 떠 있음 → 다음 번에 다시 봄
      }
    }
    await sleep(pause);
  }
  return found;
}

// ---------- 크롬 열고 닫기 ----------

const findChrome = () => [
  ...[process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .map((folder) => join(folder, "Google", "Chrome", "Application", "chrome.exe")),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  join(homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
].find((path) => existsSync(path));

// 포트를 0으로 열면 크롬이 빈 번호를 골라 이 파일에 적어 줌. 이 PC 안에서만 연결됨
async function readPort(profile) {
  const file = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 60; i += 1) {
    if (existsSync(file)) {
      const port = Number(readFileSync(file, "utf8").split("\n")[0]);
      if (port > 0) return port;
    }
    await sleep(500);
  }
  throw new Error("크롬 창을 열지 못했어요.");
}

// 크롬이 파일을 다 놓을 때까지 몇 번 다시 해 봄
async function removeProfile(profile) {
  for (let i = 0; i < 10; i += 1) {
    try {
      rmSync(profile, { recursive: true, force: true });
      return true;
    } catch {
      await sleep(500);
    }
  }
  return false;
}

// ---------- 학점계산기로 옮기기 ----------

// 한글이 깨지지 않게 \uXXXX로 적음. JSON이라 읽을 때 저절로 한글로 돌아옴
export const toAscii = (data) =>
  JSON.stringify(data).replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

const isWindows = process.platform === "win32";
const copy = (text) => execFileSync(isWindows ? "clip" : "pbcopy", { input: text });
const openInBrowser = (url) =>
  isWindows ? execFileSync("cmd", ["/c", "start", "", url]) : execFileSync("open", [url]);

async function main() {
  const log = (text) => console.log(text);
  if (typeof WebSocket === "undefined") throw new Error("Node.js 22 이상이 필요해요. nodejs.org에서 새 버전을 설치해 주세요.");
  const chrome = findChrome();
  if (!chrome) throw new Error("크롬을 찾지 못했어요. 크롬을 설치하고 다시 실행해 주세요.");

  const readers = {
    grades: makeReader(readPart("collect"), "importGrades"),
    extra: makeReader(readPart("extra"), "importExtra"),
  };

  log("크롬 창이 열리면 두 탭(학교 포털, SEMS+)에서 각각 로그인해 주세요. 그다음은 알아서 읽어요.");
  log("SEMS+가 저절로 안 넘어가면 인증 > 내 인증 현황 > 비교과 졸업인증을 눌러 주세요.");
  log("하나만 가져오려면 하나만 로그인하고 이 창에서 Enter를 눌러요.\n");

  const profile = mkdtempSync(join(tmpdir(), "seowon-credit-"));
  const browser = spawn(
    chrome,
    [`--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", `${PORTAL}/`, `${SEMS}/`],
    { stdio: "ignore" },
  );
  const closed = new Promise((resolve) => {
    browser.once("exit", resolve);
    browser.once("error", resolve);
  });
  let isStopped = false;
  const input = createInterface({ input: process.stdin });
  input.once("line", () => { isStopped = true; });
  input.once("SIGINT", () => { isStopped = true; });

  let found;
  try {
    found = await collect({ port: await readPort(profile), readers, log, isStopped: () => isStopped });
  } finally {
    input.close();
    browser.kill();
    await Promise.race([closed, sleep(5000)]);
    if (!(await removeProfile(profile))) log(`임시 폴더를 지우지 못했어요. 직접 지워 주세요: ${profile}`);
  }

  if (!found.grades && !found.extra) {
    log("\n가져온 것이 없어요. 다시 실행해 주세요.");
    return;
  }
  copy(toAscii({ app: "seowon-credit-all", version: 1, ...found }));
  openInBrowser(APP_URL);
  log("\n다 읽었어요. 방금 열린 학점계산기에서 Ctrl + V를 한 번 누르고 확인해 주세요.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  });
}
