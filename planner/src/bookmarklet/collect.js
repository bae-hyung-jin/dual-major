/* oxlint-disable no-unused-vars, no-unused-expressions */
// 학교 포털에서 실행되는 "성적 가져오기" 북마크의 코드.
// 앱에 합쳐지지 않고 글자 그대로 북마크 주소가 됨(lib/bookmarklet.js). 그래서 import를 쓸 수 없고,
// 다른 북마크와 같이 쓰는 코드(shared.js)는 "__SHARED__" 자리에 들어감.
// 주석은 이렇게 한 줄을 통째로 써야 함(북마크를 만들 때 주석 줄을 지움).
//
// 하는 일: 이미 로그인된 화면에서 내 성적을 읽음 → 앱에 필요한 칸만 골라 학점계산기로 보냄.
// 비밀번호와 학번은 읽지도 묻지도 않고, 학점계산기 말고 다른 곳으로는 아무것도 안 보냄.
(async (appUrl) => {
  const PORTAL = "https://info.seowon.ac.kr";
  const API = "/sch/sgra/SgradcCtr/";
  const MENU = "?menuId=M106021&pgmId=P004511";
  const TERMS = { 10: "1학기", 11: "여름학기", 20: "2학기", 21: "겨울학기", 30: "3학기", 40: "4학기" };

  "__SHARED__";

  if (location.origin !== PORTAL) {
    show("학교 포털에 로그인하고 성적조회 화면에서 눌러 주세요.", [
      ["포털 열기", () => window.open(PORTAL, "_blank", "noopener")],
    ]);
    return;
  }

  // ---------- 성적 읽기 ----------

  // 포털의 성적조회 화면이 보내는 것과 같은 요청. 로그인 쿠키는 브라우저가 알아서 붙임
  const request = async (name, syy, smtCd) => {
    const response = await fetch(API + name + MENU, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dsParam: { syy, smtCd } }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 401 || response.status === 403) throw new Error("login");
    if (!response.ok) throw new Error(`서버 오류 ${response.status}`);
    const text = await response.text();
    // 로그인이 풀리면 JSON 대신 로그인 화면(HTML)이 옴
    if (text.trim().startsWith("<")) throw new Error("login");
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("응답을 읽을 수 없어요");
    }
  };

  // 잠깐 끊긴 것일 수 있으니 한 번만 더 해 봄. 로그인 문제면 다시 해도 똑같아서 바로 멈춤
  const requestTwice = async (...args) => {
    try {
      return await request(...args);
    } catch (error) {
      if (error.message === "login") throw error;
      return request(...args);
    }
  };

  const label = ({ syy, smtCd }) => `${syy}년 ${TERMS[smtCd] ?? smtCd}`;
  let payload;
  try {
    show("성적을 읽고 있어요.");
    const totals = await requestTwice("findGradeTotalDtlsStuList.do", "", "");
    if (!Array.isArray(totals?.dsSgra251)) {
      // 칸 이름만 보여 줌(성적 값은 안 보여 줌). 포털이 바뀌었을 때 고치는 단서가 됨
      throw new Error(`응답 모양이 달라요: ${Object.keys(totals ?? {}).join(", ") || "빈 응답"}`);
    }
    const semesters = totals.dsSgra251.filter((s) => s.syy && s.smtCd);
    if (semesters.length === 0) {
      show("포털에 확정된 성적이 아직 없어요.");
      return;
    }

    // 학교 서버에 한꺼번에 몰리지 않게 한 학기씩 차례로 읽음
    const rows = [];
    const failed = [];
    let schoolCredits = 0;
    for (const [i, semester] of semesters.entries()) {
      show(`성적을 읽고 있어요. (${i + 1}/${semesters.length}학기)`);
      try {
        const data = await requestTwice("findGradeMastrDtlsStuList.do", semester.syy, semester.smtCd);
        if (!Array.isArray(data?.dsSgra211)) throw new Error("응답 모양이 달라요");
        rows.push(
          ...data.dsSgra211.map((row) => ({
            syy: semester.syy,
            smtCd: semester.smtCd,
            subjtCd: row.subjtCd,
            subjtNm: row.subjtNm,
            cmpsjCdt: row.cmpsjCdt,
            cmpsjGradeGrdCd: row.cmpsjGradeGrdCd,
            cmpsjDivCd: row.cmpsjDivCd,
          })),
        );
        schoolCredits += Number(semester.acqsCdt);
      } catch (error) {
        if (error.message === "login") throw error;
        failed.push(label(semester));
      }
    }
    if (rows.length === 0) throw new Error("과목을 하나도 읽지 못했어요");
    payload = {
      app: "seowon-credit-import",
      version: 1,
      dsSgra211: rows,
      failed,
      // 학교가 센 취득학점. 앱에서 빠진 과목이 없는지 비교할 때만 씀
      schoolCredits: Number.isFinite(schoolCredits) ? schoolCredits : null,
    };
  } catch (error) {
    show(
      error.message === "login"
        ? "포털 로그인이 풀린 것 같아요. 다시 로그인하고 성적조회 화면을 연 다음 눌러 주세요."
        : `성적을 읽지 못했어요. 성적조회 화면을 새로고침하고 다시 눌러 주세요.\n(${error.message})`,
    );
    return;
  }

  // ---------- 학점계산기로 보내기 ----------

  const summary =
    `${payload.dsSgra211.length}과목을 읽었어요.` +
    (payload.failed.length > 0 ? `\n읽지 못한 학기: ${payload.failed.join(", ")}` : "");

  sendToApp({
    summary,
    hash: "#import",
    message: { type: "seowon-credit:grades", payload },
    copyText: JSON.stringify(payload),
  });
})("__APP_URL__");
