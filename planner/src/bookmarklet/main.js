/* oxlint-disable no-undef, no-unused-vars, no-unused-expressions */
// 북마크의 코드. 하나로 성적, 교과과정표, 비교과를 모두 가져옴.
// 앱에 합쳐지지 않고 글자 그대로 북마크 주소가 됨(lib/bookmarklet.js). 그래서 import를 쓸 수 없고,
// "__이름__" 자리에 이 폴더의 다른 파일이 글자 그대로 들어감.
// 주석은 이렇게 한 줄을 통째로 써야 함(북마크를 만들 때 주석 줄을 지움).
((appUrl) => {
  "__SHARED__";
  "__GRADES__";
  "__CURRICULUM__";
  "__EXTRA__";

  // 지금 어느 학교 사이트에 있는지 보고 맞는 것을 가져옴
  const PORTAL = "https://info.seowon.ac.kr";
  const SEMS = "https://semsplus.seowon.ac.kr";
  const run = {
    [PORTAL]: importGrades,
    "https://www.seowon.ac.kr": importCurriculum,
    [SEMS]: importExtra,
  }[location.origin];

  if (run) {
    run();
    return;
  }
  show(
    "학교 화면에서 눌러 주세요.\n성적: 학교 포털\n비교과: SEMS+의 비교과 졸업인증\n교과과정표: 학과 홈페이지의 교과과정표",
    [
      ["포털 열기", () => window.open(PORTAL, "seowon-school")],
      ["SEMS+ 열기", () => window.open(SEMS, "seowon-school")],
    ],
  );
})("__APP_URL__");
