/* oxlint-disable no-unused-vars, no-unused-expressions */
// 학과 홈페이지의 "교과과정표" 페이지에서 실행되는 "교과과정표 가져오기" 북마크의 코드.
// collect.js처럼 글자 그대로 북마크 주소가 됨. 주석은 한 줄을 통째로 써야 함.
//
// 하는 일: 사람이 직접 열어 둔 화면에 보이는 표만 읽어서 학점계산기로 보냄.
// 학교는 프로그램이 이 페이지들을 돌며 읽는 것을 막아 두었으므로, 여기서 다른 페이지를 부르지 않음.
((appUrl) => {
  const SITE = "https://www.seowon.ac.kr";

  "__SHARED__";

  if (location.origin !== SITE) {
    show("학과 홈페이지의 교과과정표 화면에서 눌러 주세요.");
    return;
  }

  const clean = (node) => (node?.textContent ?? "").replace(/\s+/g, " ").trim();
  const tables = [];
  let notSearched = false;
  for (const table of document.querySelectorAll("table")) {
    const rows = [...table.rows].map((row) => [...row.cells].map(clean));
    const titles = (rows[0] ?? []).map((title) => title.replace(/\s/g, ""));
    if (!titles.includes("학년") || !titles.some((title) => title.endsWith("과목명"))) continue;

    // 연도는 고르기만 하고 "검색"을 안 누르면 표가 그대로라서, 페이지가 열릴 때 골라져 있던 연도를 씀
    const form = table.closest("form");
    const select = form?.querySelector("select[name=findYear]");
    const opened = select && [...select.options].find((option) => option.defaultSelected);
    if (select && opened && select.value !== opened.value) notSearched = true;
    tables.push({
      title: clean(form?.querySelector("label[for=findYear]")).replace(/\s*검색할.*$/, ""),
      year: opened?.value ?? "",
      text: rows.map((row) => row.join("\t")).join("\n"),
    });
  }

  if (notSearched) {
    show("연도를 바꿨으면 옆의 “검색”을 누르고, 표가 바뀐 다음 다시 눌러 주세요.");
    return;
  }
  if (tables.length === 0) {
    show("이 화면에서 교과과정표를 찾지 못했어요. 표가 PDF나 그림이면 학점계산기의 “PDF로 넣기”를 써 주세요.");
    return;
  }

  sendToApp({
    summary: `교과과정표 ${tables.length}개를 읽었어요.`,
    hash: "#import-curriculum",
    message: {
      type: "seowon-credit:curriculum",
      payload: { app: "seowon-credit-curriculum", version: 1, path: location.pathname, tables },
    },
    // "표 붙여 넣기" 칸이 읽는 모양. 첫 줄은 사람이 알아보게 적은 것이라 칸이 하나뿐이고, 앱은 건너뜀
    copyText: tables.map((t) => `${t.year ? `${t.year}년 ` : ""}${t.title}\n${t.text}`).join("\n\n"),
  });
})("__APP_URL__");
