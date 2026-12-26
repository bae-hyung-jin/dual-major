// 계산과 불러오기 테스트. 실행: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import vm from "node:vm";
import { makeReader, toAscii } from "../scripts/my-import.mjs";
import {
  getAreaCredits, getCreditsToGraduate, getEarnedCredits, getGeCredits, getGpa, getGraduationShare, getPercent, groupBySemester,
  normalizeGrade, parseCredit,
} from "../src/lib/calc.js";
import { CONTACT_URL } from "../src/data/contact.js";
import { checkContactUrl, makeReport } from "../src/lib/contact.js";
import { assumePassed, findOldRetakes, findRetakable, makeCourse, mergeCourses } from "../src/lib/course.js";
import { PAGES, getNextAction, getPageLabel, getSteps, readPlace } from "../src/lib/pages.js";
import {
  editItem, getItemStatus, groupItems, makeItem, mergeItems, normalizeKind, parseCurriculumText, splitByMajor, tagMajor,
} from "../src/lib/curriculum.js";
import { APP_GUIDE } from "../src/data/guide.js";
import { getCurriculumPage, isAllowedCurriculumPath } from "../src/data/curriculumPages.js";
import { COMPUTER_MAJOR_2022, findCurriculum, MULTIMEDIA_MAJOR } from "../src/data/presets.js";
import {
  APP_TAB, getAppUrl, listenForBookmark, makeBookmarklet, PORTAL_ORIGIN, SCHOOL_ORIGIN, SCHOOL_TAB, SEMS_ORIGIN,
} from "../src/lib/bookmarklet.js";
import { pickItems, readCurriculumPayload } from "../src/lib/curriculumImport.js";
import { readPaste } from "../src/lib/pasteImport.js";
import { parsePortalData, parsePortalJson } from "../src/lib/portalImport.js";
import { getMaxACount, getNeededAverage, normalizeSim, simulate } from "../src/lib/simulate.js";
import { getExtraRows, normalizeExtra, readExtraPayload } from "../src/lib/extra.js";
import { addReadyItems, findEmptied } from "../src/lib/ready.js";
import { isFolded, normalizeView, toggleFold, SHOWS } from "../src/lib/view.js";
import { getEmptyData, load, makeBackup, parseBackup, save } from "../src/lib/storage.js";
import { POST as adminPost } from "../api/admin.js";
import { GET as curriculumGet } from "../api/curriculum.js";
import { describeAdminError, getAdminCurriculumTargets } from "../src/lib/adminClient.js";
import { SchoolError, isAdminId, lockRsa, readCourses, readExtra, readGrades } from "../src/lib/adminSchool.js";
import { extractAutoItems, fetchCurriculumForMajor } from "../src/lib/autoCurriculum.js";

const course = (name, credit, grade, area, more) => makeCourse({ name, credit, grade, area, ...more });

// 브라우저가 아니라서 localStorage를 흉내 낸 것
beforeEach(() => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
});

const TABLE_2022 = findCurriculum(MULTIMEDIA_MAJOR, "2022").items;

test("성적 글자 맞추기", () => {
  assert.equal(normalizeGrade(" a0 "), "A");
  assert.equal(normalizeGrade("BO"), "B");
  assert.equal(normalizeGrade("a+"), "A+");
  assert.equal(normalizeGrade("np"), "N");
  assert.equal(normalizeGrade(""), "");
  assert.equal(normalizeGrade("F0"), null);
  assert.equal(normalizeGrade("E"), null);
});

test("숫자가 아닌 학점은 막기", () => {
  for (const bad of ["abc", "", "0", "-3", "1e999", null, undefined, NaN]) assert.equal(parseCredit(bad), null);
  assert.equal(parseCredit("3"), 3);
  assert.equal(parseCredit("0.5"), 0.5);
});

test("P는 평점에서 빼고, F는 이수 학점에서 빼고, I/N/R/W와 미정은 둘 다 빼기", () => {
  const list = [
    course("가", 3, "A+", "주전공"), course("나", 3, "F", "주전공"), course("다", 2, "P", "주전공"),
    ...["I", "N", "R", "W", ""].map((g) => course("라" + g, 3, g, "주전공")),
  ];
  assert.deepEqual(getGpa(list), { credits: 6, points: 13.5, average: 2.25 });
  assert.equal(getEarnedCredits(list), 5);
  assert.equal(getAreaCredits(list, "주전공"), 5);
});

test("평점 있는 과목이 없으면 평균은 null", () => {
  assert.equal(getGpa([]).average, null);
  assert.equal(getGpa([course("가", 1, "P", "")]).average, null);
});

test("한 학기 예시: 영역별 합계와 평균", () => {
  const list = [
    course("전공 1", 3, "A", "주전공"), course("전공 2", 3, "B+", "주전공"),
    course("복전 1", 3, "B", "복수전공"),
    course("교양 1", 2, "A+", "교양선택"), course("SU인성코칭Ⅲ", 1, "P", "교양필수"),
    course("일선 1", 2, "C", "일반선택"),
  ];
  assert.equal(getEarnedCredits(list), 14);
  assert.equal(getGpa(list).average, 3.42); // 44.5 / 13 = 3.423
  assert.deepEqual(["주전공", "복수전공", "교양"].map((a) => getAreaCredits(list, a)), [6, 3, 3]);
  assert.deepEqual(getGeCredits(list), { "중점교양": 1, "기초학업(공통)": 0, "기초학업(융합)": 0, "기초학업(계열)": 0, "균형교양": 2 });
});

test("막대: 0으로 안 나누고 100%를 안 넘기", () => {
  assert.equal(getPercent(0, 0), 100);
  assert.equal(getPercent(50, 40), 100);
  assert.equal(getPercent(9, 36), 25);
});

test("학기 정렬: 최근 학기가 위, 미정은 아래", () => {
  const s = (year, term) => course("가", 1, "A", "", { year, term });
  const labels = groupBySemester([s("2025", "20"), s("", ""), s("2026", "10"), s("2025", "21")]).map((g) => g.label);
  assert.deepEqual(labels, ["2026년 1학기", "2025년 겨울학기", "2025년 2학기", "학기 미정"]);
});

test("전각 글자 과목명도 대영역 찾기, 직접 비운 값은 유지", () => {
  assert.equal(course("ＳＵ인성코칭Ⅰ", 1, "P", "교양필수").geArea, "중점교양");
  assert.equal(course("사고와표현ＩＩ－말하기", 2, "A", "교양필수").geArea, "기초학업(공통)");
  assert.equal(course("처음 보는 교양", 2, "A", "교양필수").geArea, "");
  assert.equal(course("가", 2, "A", "교양선택", { geArea: "" }).geArea, "");
  assert.equal(course("가", 2, "A", "주전공", { geArea: "균형교양" }).geArea, "");
});

test("포털 예시 읽기: 모르는 이수구분은 비워 두기", () => {
  const { courses, skipped, error } = parsePortalJson(readFileSync(new URL("../sample/portal-sample.json", import.meta.url), "utf8"));
  assert.equal(error, "");
  assert.deepEqual(skipped, []);
  assert.deepEqual(courses.map((c) => c.area), ["주전공", "복수전공", "교양필수", "교양선택", ""]);
  assert.ok(courses.every((c) => c.year === "2025" && c.term === "10"));
});

test("포털 응답: 학기 코드 없이 이름만, 감싼 모양, 숫자 코드, 못 읽는 줄", () => {
  const rows = [
    { syy: 2026, smtNm: "2학기", subjtNm: "가", cmpsjCdt: "3", cmpsjGradeGrdCd: "A0", cmpsjDivCd: 9, stuno: "비밀" },
    { syy: 2026, smtNm: "2학기", subjtNm: "나", cmpsjCdt: null, cmpsjGradeGrdCd: "A" },
  ];
  const { courses, skipped } = parsePortalJson(JSON.stringify({ result: { dsSgra211: rows } }));
  assert.equal(courses.length, 1);
  assert.deepEqual([courses[0].term, courses[0].grade, courses[0].area], ["20", "A", "복수전공"]);
  assert.ok(!JSON.stringify(courses).includes("비밀"));
  assert.deepEqual(skipped, ["나"]);
});

test("잘못 붙여 넣으면 안내하기", () => {
  assert.ok(parsePortalJson(" ").error);
  assert.ok(parsePortalJson("<html>").error);
  assert.ok(parsePortalJson('{"dsSgra251":[{"syy":"2026"}]}').error);
  assert.ok(parsePortalJson("null").error);
});

test("두 번 불러와도 안 겹치고, 학기 미정 과목은 채워 넣기", () => {
  const old = [course("가 과목", 3, "", "주전공")];
  const incoming = [course("가과목", 3, "A", "주전공", { year: "2026", term: "20", code: "X1" })];
  const once = mergeCourses(old, incoming);
  const twice = mergeCourses(once, incoming);
  assert.equal(twice.length, 1);
  assert.deepEqual([twice[0].grade, twice[0].year, twice[0].id], ["A", "2026", old[0].id]);
  // 다른 학기에 다시 들은 과목은 따로 남김
  assert.equal(mergeCourses(once, [{ ...incoming[0], id: "z", term: "21" }]).length, 2);
});

test("원본 앱 데이터 가져오기: 원본 저장값은 그대로", () => {
  const original = JSON.stringify([
    { name: "가", credit: "3", grade: "A+", area: "교양선택" },
    { name: "나", credit: "2", grade: "B" }, // 영역이 생기기 전에 저장된 과목
  ]);
  localStorage.setItem("courses", original);
  const list = load("courses");
  assert.deepEqual(list.map((c) => [c.credit, c.area, c.geArea]), [[3, "교양선택", "균형교양"], [2, "", ""]]);
  save("courses", []);
  assert.equal(localStorage.getItem("courses"), original);
  assert.deepEqual(load("courses"), []); // 다 지운 뒤 다시 켜도 원본 과목이 되살아나지 않음
});

test("깨진 저장값이 있어도 기본값으로 켜지기", () => {
  localStorage.setItem("courses", "{깨짐");
  localStorage.setItem("seowon-credit:settings", '{"majorType":"?","required":{"주전공":null,"교양":-1,"총학점":120}}');
  assert.deepEqual(load("courses"), []);
  const settings = load("settings");
  assert.equal(settings.majorType, "double");
  assert.deepEqual(settings.required, { 총학점: 120, 주전공: 36, 복수전공: 36, 단일전공: 60, 교양: 40 });
  save("settings", { ...settings, majorType: "single" });
  assert.equal(load("settings").majorType, "single");
});

test("평균은 소수 셋째 자리에서 버림", () => {
  assert.equal(getGpa([course("가", 4, "A", ""), course("나", 3, "B+", "")]).average, 3.78); // 26.5 / 7 = 3.7857
  assert.equal(getGpa([course("가", 3, "A+", ""), course("나", 2, "A+", "")]).average, 4.5);
  // 딱 떨어지는 값이 소수 오차로 0.01 깎이지 않는지: 가능한 조합을 정수 계산과 비교
  for (let a = 1; a <= 40; a++) {
    for (let b = 1; b <= 40; b++) {
      const { average } = getGpa([{ grade: "A+", credit: a }, { grade: "D+", credit: b }]);
      assert.equal(Math.round(average * 100), Number((BigInt(a * 45 + b * 15) * 10n) / BigInt(a + b)));
    }
  }
});

const old = { year: "2025", term: "10" };
const late = { year: "2026", term: "10" };

test("재수강: 예전 성적이 남아 있으면 찾고, R이면 넘어가기", () => {
  const list = [course("자료구조", 3, "D", "주전공", { ...old, code: "A1" }), course("자료 구조", 3, "B+", "주전공", { ...late, code: "B9" })];
  assert.deepEqual(findOldRetakes(list).map((c) => c.grade), ["D"]);
  assert.deepEqual(findRetakable(list), []);
  list[0].grade = "R";
  assert.deepEqual(findOldRetakes(list), []);
});

test("재수강 가능: C+ 이하만", () => {
  const list = ["A", "B", "C+", "D", "F", "P", "R", ""].map((g, i) => course("과목" + i, 3, g, "", old));
  assert.deepEqual(findRetakable(list).map((c) => c.grade), ["C+", "D", "F"]);
});

test("시뮬레이터: 진짜 과목은 그대로, 예상·재수강·가상 과목 반영", () => {
  const f = course("가", 3, "F", "주전공", old);
  const now = course("나", 3, "", "주전공", late);
  const list = [f, course("다", 3, "A", "교양선택", old), now];
  const sim = { ...normalizeSim(null), expected: { [now.id]: "A+" }, retakes: { [f.id]: "B+" }, extra: [course("라", 2, "P", ""), course("마", 2, "", "")] };
  const { semester, total } = simulate(list, sim);
  assert.deepEqual(getGpa(semester), { credits: 6, points: 24, average: 4 });
  assert.deepEqual(getGpa(total), { credits: 9, points: 36, average: 4 });
  assert.equal(getEarnedCredits(total), 11);
  assert.deepEqual(list.map((c) => c.grade), ["F", "A", ""]);
});

test("시뮬레이터: 이번 학기 과목이 재수강이면 예전 성적을 빼고 계산", () => {
  const now = course("가", 3, "", "주전공", late);
  const list = [course("가", 3, "D", "주전공", old), now];
  const { total } = simulate(list, { ...normalizeSim(null), expected: { [now.id]: "B" } });
  assert.deepEqual(getGpa(total), { credits: 3, points: 9, average: 3 });
  assert.equal(getEarnedCredits(total), 3);
});

test("시뮬레이터 저장값: 모르는 성적과 B+보다 높은 재수강 성적은 버리기", () => {
  const sim = normalizeSim({ expected: { a: "A", b: "Z", c: "" }, retakes: { a: "A+", b: "B+" }, extra: [{ name: "" }] });
  assert.deepEqual([sim.expected, sim.retakes, sim.extra, sim.target], [{ a: "A" }, { b: "B+" }, [], "4.0"]);
});

test("목표 평점에 필요한 평균", () => {
  assert.equal(getNeededAverage({ points: 105, credits: 30 }, 30, 4), 4.5); // (240 - 105) / 30
  assert.equal(getNeededAverage({ points: 0, credits: 0 }, 10, 3.3), 3.3);
  assert.equal(getNeededAverage({ points: 105, credits: 30 }, 7, 3.6), 4.03); // 28.2 / 7 = 4.0285 → 올림
  assert.equal(getNeededAverage({ points: 450, credits: 100 }, 1, 1), 0);
  for (const [remaining, target] of [[0, 4], [NaN, 4], [10, 4.6], [10, NaN], [-1, 4]]) {
    assert.equal(getNeededAverage({ points: 10, credits: 3 }, remaining, target), null);
  }
});

test("A 최대 인원은 버림", () => {
  assert.deepEqual([28, 31, 25, 21, 10].map((n) => getMaxACount(n, 40)), [11, 12, 10, 8, 4]);
  assert.equal(getMaxACount(100, 35), 35);
  assert.equal(getMaxACount(0, 40), null);
  assert.equal(getMaxACount(30, NaN), null);
});

test("이수구분 이름 맞추기", () => {
  assert.equal(normalizeKind("전공필수"), "전필");
  assert.equal(normalizeKind("전필", true), "복필");
  assert.equal(normalizeKind("교양 선택", true), "교선");
  assert.equal(normalizeKind("복수선택"), "복선");
  assert.equal(normalizeKind("교직필수"), null);
  assert.equal(normalizeKind("일반선택"), null);
});

test("시트에서 복사한 표 읽기: 제목 줄 순서, 빈 줄, 못 읽는 줄", () => {
  const text = [
    "\t미디어 전공", "", "\t학년\t학기\t이수구분\t교과목번호\t교과목명\t학점 \t비고",
    "\t3\t1\t전필\tU1\t웹제작\t3\t공통", "\t3\t2\t전선\tU2\t앱제작\t\t", "\t\t\t\t\t\t29",
  ].join("\r\n");
  const { items, skipped } = parseCurriculumText(text, false);
  assert.deepEqual(items.map(({ id: _id, ...rest }) => rest), [{ grade: "3", term: "10", kind: "전필", code: "U1", name: "웹제작", credit: 3, major: "", subs: [] }]);
  assert.deepEqual(skipped, ["앱제작"]);
  assert.equal(parseCurriculumText("2,2학기,전선,알고리즘,3", true).items[0].kind, "복선");
  assert.deepEqual(parseCurriculumText("아무 말", false), { items: [], skipped: [], tables: 0 });
});

test("학과 홈페이지에서 복사한 표 읽기: 띄어 쓴 제목, 표 설명 글, 표가 둘일 때", () => {
  const head = "학년\t학기\t이수 구분\t교과목 번호\t교과 구분\t교과목명\t학점\t강의\t실습 실기";
  const text = [
    "2026년", "검색", "교과과목 학년,학기,이수구분,교과목번호,교과목명,학점,강의,실습실기를 나타내는 테이블입니다.", head,
    "2\t1학기\t전공필수\tU755328\t\t모션그래픽스Ⅰ\t2\t1\t2", "2\t2학기\t전공선택\t757004\t\tＪａｖａＳｃｒｉｐｔ\t2\t1\t2",
    "※ 교과과정 수정 요청: [전공] 학사지원팀, [교양] 휴머니티교양대학, [대학원] 대학원",
  ].join("\n");
  const { items, skipped, tables } = parseCurriculumText(text, false);
  assert.deepEqual(items.map((i) => [i.grade, i.term, i.kind, i.code, i.name, i.credit]), [
    ["2", "10", "전필", "U755328", "모션그래픽스Ⅰ", 2], ["2", "20", "전선", "757004", "ＪａｖａＳｃｒｉｐｔ", 2],
  ]);
  assert.deepEqual([skipped, tables], [[], 1]);
  assert.equal(parseCurriculumText(`${text}\n${text}`, true).tables, 2);
});

test("교과과정표: 이수 상태와 묶기, 두 번 넣어도 안 겹치기", () => {
  const item = makeItem({ grade: "1", term: "1", kind: "전필", name: "가", credit: 3 });
  assert.equal(getItemStatus(item, []), "");
  assert.equal(getItemStatus(item, [course("가", 3, "", "")]), "수강 중");
  assert.equal(getItemStatus(item, [course("가", 3, "F", "")]), "다시 듣기");
  assert.equal(getItemStatus(item, [course("가", 3, "R", ""), course("가", 3, "B", "")]), "이수");
  const multimedia = TABLE_2022.map((raw) => makeItem(raw));
  assert.ok(multimedia.every(Boolean));
  assert.deepEqual(groupItems(multimedia).map((g) => g.label), [1, 2, 3, 4].flatMap((n) => [`${n}학년 1학기`, `${n}학년 2학기`]));
  assert.equal(mergeItems(multimedia, TABLE_2022.map((raw) => makeItem(raw))).length, multimedia.length);
});

test("교과과정표 고치기와 대치과목", () => {
  const settings = { majorType: "double", guide: { year: "2022", major: "가학과", second: "나학과" } };
  const make = (name, kind = "전필") => makeItem({ grade: "1", term: "1", kind, name, credit: 3 });
  const items = tagMajor([make("옛과목"), make("다른과목")], settings);
  const [old] = items;
  const edit = (changes, list = items) => editItem(list, old.id, changes, settings);

  // 대치과목을 적으면 어느 쪽을 들어도 이수. 띄어쓰기가 달라도 같은 과목으로 봄
  const { items: next } = edit({ subs: " 새과목, 새 과목, 옛과목, 셋째과목 ," });
  assert.deepEqual(next[0].subs, ["새과목", "셋째과목"]);
  assert.equal(next[0].id, old.id);
  assert.equal(getItemStatus(old, [course("새과목", 3, "A", "")]), "");
  assert.equal(getItemStatus(next[0], [course("새 과목", 3, "A", "")]), "이수");
  assert.equal(getItemStatus(next[0], [course("셋째과목", 3, "", "")]), "수강 중");
  assert.equal(getItemStatus(next[0], [course("옛과목", 3, "F", ""), course("새과목", 3, "B", "")]), "이수");

  // 같은 표를 다시 넣어도 대치과목은 남음
  assert.deepEqual(mergeItems(next, [make("옛과목", "전선")])[0], { ...next[0], major: "", kind: "전선" });

  // 필수에서 선택으로 바꾸면 학과는 그대로, 복수전공으로 바꾸면 학과도 바뀜
  assert.equal(edit({ kind: "전선" }).items[0].major, "가학과");
  assert.equal(edit({ kind: "복선" }).items[0].major, "나학과");
  assert.match(edit({ credit: "" }).error, /학점/);
  assert.match(edit({ name: "다른 과목" }).error, /이미/);
  assert.deepEqual(items[0].subs, []); // 원래 목록은 안 바뀜
  // 대치과목 없이 저장된 예전 데이터
  assert.deepEqual(makeItem({ ...old, subs: undefined }).subs, []);
});

test("백업 파일: 저장했다가 되살리면 그대로, 다른 파일은 거절", () => {
  const data = { courses: [course("가", 3, "A", "주전공", late)], settings: load("settings"), sim: normalizeSim({ target: "3.8" }), curriculum: [makeItem(TABLE_2022[0])], extra: { ...normalizeExtra(null), 실용인: { required: 2, done: 1 } }, view: { show: "must", folded: ["grades:2025-10"], emptied: [] } };
  data.settings.majorType = "single";
  assert.deepEqual(parseBackup(makeBackup(data)), data);
  assert.equal(parseBackup('{"courses":[]}'), null);
  assert.equal(parseBackup("null"), null);
  assert.equal(parseBackup("엉뚱한 파일"), null);
  // 과목만 든 파일이면 나머지는 기본값
  assert.equal(parseBackup('{"app":"seowon-credit","courses":[{"name":"가"}]}').settings.required.교양, 40);
});

test("졸업까지 최소 학점: 전체와 영역 중 더 큰 쪽", () => {
  const settings = load("settings"); // 130, 36/36/40, 단일 60
  assert.deepEqual(getCreditsToGraduate([], settings), { byArea: 112, byTotal: 130, credits: 130 });
  // 일반선택을 많이 들으면 전체보다 영역이 더 많이 남음
  const free = Array.from({ length: 10 }, (_, i) => course("일선" + i, 3, "A", "일반선택"));
  assert.deepEqual(getCreditsToGraduate(free, settings), { byArea: 112, byTotal: 100, credits: 112 });
  assert.equal(getCreditsToGraduate(free, { ...settings, majorType: "single" }).credits, 100);
  // 교양 40학점을 한 대영역에만 몰아 들으면 나머지 대영역이 남음
  const ge = Array.from({ length: 20 }, (_, i) => course("교양" + i, 2, "A", "교양선택"));
  assert.equal(getCreditsToGraduate(ge, settings).byArea, 72 + 21);
});

test("수강 중인 과목을 통과로 보기: 이미 이수한 과목의 재수강은 두 번 안 세기", () => {
  const list = [course("가", 3, "D", "주전공", old), course("가", 3, "", "주전공", late), course("나", 2, "", "주전공", late), course("다", 3, "F", "", old), course("다", 3, "", "", late)];
  assert.equal(getEarnedCredits(assumePassed(list)), 3 + 2 + 3);
});

const readSource = (name) => readFileSync(new URL(`../src/bookmarklet/${name}.js`, import.meta.url), "utf8");

const PARTS = { SHARED: "shared", GRADES: "collect", CURRICULUM: "curriculum", EXTRA: "extra" };

test("북마크 주소: 주석이 없고 문법이 맞고, 네 파일과 앱 주소가 들어감", () => {
  const parts = Object.fromEntries(Object.entries(PARTS).map(([name, file]) => [name, readSource(file)]));
  const url = makeBookmarklet(readSource("main"), parts, 'https://example.com/a"$&b');
  assert.ok(url.startsWith("javascript:"));
  const code = decodeURIComponent(url.slice("javascript:".length));
  assert.doesNotMatch(code, /^\s*\/[/*]/m);
  assert.doesNotMatch(code, /"__[A-Z_]+__"/);
  for (const name of ["sendToApp", "importGrades", "importCurriculum", "importExtra"]) {
    assert.ok(code.includes(`const ${name} = `), name);
  }
  for (const origin of [PORTAL_ORIGIN, SCHOOL_ORIGIN, SEMS_ORIGIN]) assert.ok(code.includes(`"${origin}"`), origin);
  assert.ok(code.endsWith(String.raw`)("https://example.com/a\"$&b");`));
  new Function(code); // 문법이 틀리면 여기서 에러가 남
  assert.ok(url.length < 60000); // 파이어폭스는 북마크 주소를 65,536자까지만 받음
  // 교과과정표와 비교과를 가져올 때는 학교의 다른 페이지를 부르지 않음
  for (const name of ["curriculum", "extra"]) assert.doesNotMatch(readSource(name), /fetch\(|XMLHttpRequest|\.submit\(/);
});

test("앱 주소: 웹이면 # 뒤를 빼고, 파일로 열었으면 빈 글자", () => {
  assert.equal(getAppUrl(new URL("https://example.com/app/?a=1#import")), "https://example.com/app/");
  assert.equal(getAppUrl(new URL("file:///C:/app.html")), "");
});

// 창(window) 흉내. sent에는 포털 탭으로 보낸 메시지가 쌓임
function fakeWindow(hash, hasOpener = true) {
  const sent = [];
  const handlers = new Set();
  const opener = hasOpener ? { postMessage: (message, origin) => sent.push([message.type, origin]) } : null;
  return {
    sent, opener,
    emit: (event) => handlers.forEach((handler) => handler(event)),
    location: { hash, pathname: "/", search: "" },
    history: { replaceState: () => {} },
    addEventListener: (_, handler) => handlers.add(handler),
    removeEventListener: (_, handler) => handlers.delete(handler),
  };
}

test("성적 받기: 나를 연 학교 포털이 보낸 것만 받기", () => {
  const win = fakeWindow("#import");
  const got = [];
  const stop = listenForBookmark(win, (kind, payload) => got.push([kind, payload]));
  const good = { origin: PORTAL_ORIGIN, source: win.opener, data: { type: "seowon-credit:grades", payload: 1 } };
  win.emit({ ...good, origin: "https://evil.example" });
  win.emit({ ...good, source: {} });
  win.emit({ ...good, data: { type: "다른 것" } });
  win.emit({ ...good, data: null });
  assert.deepEqual(got, []);
  win.emit(good);
  assert.deepEqual(got, [["grades", 1]]);
  assert.deepEqual(win.sent, [["seowon-credit:ready", PORTAL_ORIGIN], ["seowon-credit:received", PORTAL_ORIGIN]]);
  stop();
  win.emit(good);
  assert.equal(got.length, 1);

  // 교과과정표는 학교 홈페이지에서 온 것만
  const page = fakeWindow("#import-curriculum");
  listenForBookmark(page, (kind, payload) => got.push([kind, payload]));
  const table = { origin: SCHOOL_ORIGIN, source: page.opener, data: { type: "seowon-credit:curriculum", payload: 2 } };
  page.emit({ ...table, origin: PORTAL_ORIGIN });
  assert.equal(got.length, 1);
  page.emit(table);
  assert.deepEqual(got[1], ["curriculum", 2]);
});

test("성적 받기: 열려 있던 탭에서는 내가 연 학교 탭이 보낸 것만 받기", () => {
  const win = fakeWindow("", false);
  const got = [];
  listenForBookmark(win, (kind, payload) => got.push([kind, payload]));
  assert.equal(win.name, "seowon-credit");
  const back = [];
  const school = { opener: win, postMessage: (message, origin) => back.push([message.type, origin]) };
  const popup = { ...school, opener: school }; // 학교 탭이 띄운 창
  const good = { origin: SEMS_ORIGIN, source: school, data: { type: "seowon-credit:extra", payload: 1 } };
  win.emit({ ...good, source: { opener: null } });
  win.emit({ ...good, source: { opener: {} } });
  win.emit({ ...good, source: null });
  win.emit({ ...good, origin: PORTAL_ORIGIN });
  assert.deepEqual(got, []);
  win.emit(good);
  win.emit({ ...good, source: popup });
  assert.deepEqual(got, [["extra", 1], ["extra", 1]]);
  assert.deepEqual(back, [["seowon-credit:received", SEMS_ORIGIN], ["seowon-credit:received", SEMS_ORIGIN]]);
  // 북마크 코드에 적힌 탭 이름이 앱과 같아야 돌아올 수 있음
  assert.match(readSource("shared"), new RegExp(`window\\.open\\(appUrl \\+ hash, "${APP_TAB}"\\)`));
  assert.match(readSource("main"), new RegExp(`window\\.open\\(PORTAL, "${SCHOOL_TAB}"\\)`));
});

test("성적 받기: 평소에는 가만히 있고, 연결이 끊겼으면 null", () => {
  const normal = fakeWindow("");
  const got = [];
  listenForBookmark(normal, (kind, payload) => got.push([kind, payload]));
  assert.deepEqual([got, normal.sent], [[], []]);
  listenForBookmark(fakeWindow("#import", false), (kind, payload) => got.push([kind, payload]));
  assert.deepEqual(got, [["grades", null]]);
});

test("북마크가 보낸 교과과정표: 내 학과와 입학 연도의 표만 골라 두기", () => {
  const head = "학년\t학기\t이수 구분\t교과목 번호\t교과 구분\t교과목명\t학점";
  const table = (title, year, name) => ({ title, year, text: `${head}\n2\t1학기\t전공필수\tU1\t\t${name}\t3` });
  const payload = {
    path: "/multimedia/9647/subview.do",
    tables: [
      table("멀티미디어학부 교과과정", "2022", "공통"),
      table("미디어콘텐츠학부(멀티미디어전공) 교과과정", "2022", "멀티"),
      table("미디어콘텐츠학부(영상미디어전공) 교과과정", "2022", "영상"),
      table("미디어콘텐츠학부(멀티미디어전공) 교과과정", "2026", "새표"),
      { title: "빈 표", year: "", text: head },
    ],
  };
  const guide = { year: "2022", major: MULTIMEDIA_MAJOR, second: "소프트웨어학부 컴퓨터공학전공" };
  const both = { majorType: "double", guide };
  const chosen = (result) => result.tables.filter((t) => t.problem === "").map((t) => t.items[0].name);
  const mine = readCurriculumPayload(payload, both);
  assert.deepEqual([mine.area, mine.tables.length, chosen(mine)], ["주전공", 4, ["공통", "멀티"]]);
  assert.match(mine.tables[2].problem, /다른 전공/);
  assert.match(mine.tables[3].problem, /2022년/);

  // 같은 홈페이지라도 복수전공으로 고른 학과면 복수전공 과목이 됨
  const second = readCurriculumPayload(payload, { majorType: "double", guide: { ...guide, major: "건축학과", second: "미디어콘텐츠학부 영상미디어전공" } });
  assert.deepEqual([second.area, chosen(second)], ["복수전공", ["공통", "영상"]]);
  assert.deepEqual(pickItems(second.tables.slice(0, 1), true).map((i) => i.kind), ["복필"]);

  // 설정에 없는 학과, 설정 전, 이상한 값
  assert.equal(readCurriculumPayload({ ...payload, path: "/fashion/3953/subview.do" }, both).area, null);
  assert.deepEqual(chosen(readCurriculumPayload(payload, { majorType: "double", guide: null })), []); // 연도가 섞여 있어서 직접 고름
  const onlySchool = { majorType: "single", guide: { year: "2022", major: "미디어콘텐츠학부", second: "" } };
  assert.deepEqual(chosen(readCurriculumPayload(payload, onlySchool)), ["공통"]);
  for (const bad of [undefined, {}, { tables: "x" }, { path: 1, tables: [null, { text: 5 }] }]) {
    assert.deepEqual(readCurriculumPayload(bad, both).tables, []);
  }
});

test("북마크가 보낸 성적: 못 읽은 학기와 학교 취득학점 차이", () => {
  const row = { syy: "2026", smtCd: "10", subjtNm: "가", cmpsjCdt: 3, cmpsjGradeGrdCd: "A", cmpsjDivCd: "01" };
  const result = parsePortalData({ dsSgra211: [row, { ...row, subjtNm: "나", cmpsjGradeGrdCd: "F" }], failed: ["2025년 1학기"], schoolCredits: 5 });
  assert.deepEqual([result.courses.length, result.failed, result.creditGap], [2, ["2025년 1학기"], 2]);
  assert.equal(parsePortalData({ dsSgra211: [row], schoolCredits: null }).creditGap, 0);
  assert.ok(parsePortalData(undefined).error);
});

test("방문 기록: 모르는 화면이면 메인, 온 곳도 아는 화면만", () => {
  assert.deepEqual(readPlace(null), { page: "home", from: null });
  assert.deepEqual(readPlace({ page: "없는화면", from: "home" }), { page: "home", from: null });
  assert.deepEqual(readPlace({ page: "settings", from: "grades" }), { page: "settings", from: "grades" });
  assert.deepEqual(readPlace({ page: "settings", from: "x" }), { page: "settings", from: null });
  assert.equal(getPageLabel(null), "메인");
  assert.equal(getPageLabel("grades"), "성적");
  // 메인에 합쳐진 예전 "졸업 요건" 화면에 있던 사람은 메인으로
  assert.deepEqual(readPlace({ page: "requirements", from: "home" }), { page: "home", from: null });
});

test("진행 단계: 지금 할 단계는 하나뿐이고, 순서를 바꿔 시작해도 이어짐", () => {
  const states = (...args) => getSteps(...args).map((step) => step.state).join(" ");
  assert.equal(states("home", false, 0), "now wait wait wait");
  assert.equal(states("settings", true, 0), "done now wait wait");
  assert.equal(states("grades", false, 5), "now done wait wait"); // 성적부터 넣은 사람
  assert.equal(states("home", true, 5), "done done now open");
  assert.equal(states("curriculum", true, 5), "done done done now");
  assert.equal(states("simulator", true, 5), "done done done now");
  for (const { id } of PAGES) {
    for (const hasMajor of [false, true]) {
      for (const count of [0, 5]) {
        assert.equal(getSteps(id, hasMajor, count).filter((step) => step.state === "now").length, 1);
      }
    }
  }
});

test("다음에 할 일: 이미 그 화면이면 버튼 없이 안내만, 갈 곳은 늘 다른 화면", () => {
  assert.equal(getNextAction("home", false, 0).page, "settings");
  assert.equal(getNextAction("settings", false, 0).page, undefined);
  assert.equal(getNextAction("settings", true, 0).page, "grades");
  assert.equal(getNextAction("grades", true, 0).page, undefined);
  assert.equal(getNextAction("grades", false, 5).page, "settings");
  assert.equal(getNextAction("grades", true, 5).page, "home");
  assert.equal(getNextAction("home", true, 5).page, "curriculum");
  assert.equal(getNextAction("simulator", true, 5), null);
  for (const { id } of PAGES) assert.notEqual(getNextAction(id, true, 5)?.page, id);
});

test("졸업까지 얼마나 왔는지: 셋을 더하면 졸업 학점이고, 남은 학점은 계산과 같음", () => {
  const { settings } = getEmptyData();
  const double = { ...settings, majorType: "double" };
  const make = (credit, grade, area) => makeCourse({ name: `${area}${credit}${grade}`, credit, grade, area });
  const share = (courses) => {
    const passed = assumePassed(courses);
    const result = getGraduationShare(courses, passed, double);
    assert.equal(result.done + result.pending + result.left, double.required.총학점);
    assert.equal(result.left, getCreditsToGraduate(passed, double).credits);
    return result;
  };
  assert.deepEqual(share([]), { done: 0, pending: 0, left: 130 });
  assert.deepEqual(share([make(3, "A", "주전공"), make(3, "", "복수전공"), make(3, "F", "교양선택")]), { done: 3, pending: 3, left: 124 });
  // 한 영역만 넘치게 들으면, 들은 학점을 다 세지 않음
  const over = share([make(30, "A", "주전공"), make(30, "A", "주전공"), make(30, "A", "주전공")]);
  assert.ok(over.done < 90);
});

test("교과과정표: 설정의 전공마다 나누고, 다른 학과 과목은 섞지 않음", () => {
  const both = { majorType: "double", guide: { year: "2022", major: MULTIMEDIA_MAJOR, second: "소프트웨어학부 컴퓨터공학전공" } };
  const make = (kind, name) => makeItem({ grade: "2", term: "20", kind, name, credit: 3 });
  const items = tagMajor([make("전선", "자바프로그래밍"), make("복선", "자바프로그래밍"), make("교필", "교양")], both);
  assert.deepEqual(items.map((i) => i.major), [MULTIMEDIA_MAJOR, "소프트웨어학부 컴퓨터공학전공", ""]);
  // 이름이 같아도 주전공과 복수전공은 따로, 같은 전공이면 하나로
  assert.equal(items.reduce((list, item) => mergeItems(list, [item]), []).length, 3);
  assert.equal(mergeItems(items, [items[0]]).length, 3);

  const names = (settings) => {
    const { sections, others, hidden } = splitByMajor(items, settings);
    return [sections.map((s) => [s.area, s.items.length]), others.length, hidden.length];
  };
  assert.deepEqual(names(both), [[["주전공", 1], ["복수전공", 1]], 1, 0]);
  assert.deepEqual(names({ ...both, majorType: "single" }), [[["주전공", 1]], 1, 1]);
  assert.deepEqual(names({ ...both, guide: { ...both.guide, major: "건축학과" } }), [[["주전공", 0], ["복수전공", 1]], 1, 1]);
  assert.deepEqual(names({ majorType: "double", guide: null }), [[], 3, 0]);
});

test("앱에 든 교과과정표는 학과와 입학 연도가 맞을 때만", () => {
  assert.equal(TABLE_2022.length, 42);
  assert.ok(TABLE_2022.every((raw) => /^75[57]0\d\d$/.test(raw.code) && makeItem(raw))); // 2026년 과목번호(U75…)가 섞이지 않음
  assert.equal(findCurriculum(MULTIMEDIA_MAJOR, "2024"), null);
  assert.equal(findCurriculum("미디어콘텐츠학부 영상미디어전공", "2022"), null);
  const count = (major) => findCurriculum(major, "2026").items.length;
  assert.deepEqual(["미디어콘텐츠학부", MULTIMEDIA_MAJOR, "미디어콘텐츠학부 영상미디어전공"].map(count), [23, 34, 33]);
  for (const { items } of ["미디어콘텐츠학부", MULTIMEDIA_MAJOR, "미디어콘텐츠학부 영상미디어전공"].map((m) => findCurriculum(m, "2026"))) {
    assert.ok(items.every((raw) => makeItem(raw)));
    assert.equal(new Set(items.map((i) => i.code)).size, items.length);
  }
});

test("학과 홈페이지 주소: 2026년 학과는 모두 있고, 이름이 비슷한 다른 학과로 안 감", () => {
  const page = (name) => getCurriculumPage(name)?.match(/ac\.kr\/(\w+)\//)[1] ?? null;
  assert.equal(page("소프트웨어학부 컴퓨터공학전공"), "computer");
  assert.equal(page(MULTIMEDIA_MAJOR), "multimedia");
  assert.equal(page("디자인학과"), "swdesign");
  assert.equal(page("융합디자인학과"), null);
  assert.equal(page("사회복지학부 복지행정학전공"), "socialwelfare");
  assert.equal(page("비전학부 사회복지학전공"), null);
  assert.equal(page("비전학부 바이오코스메틱전공"), null);
  const missing = APP_GUIDE.years.find((y) => y.year === "2026").departments.map((d) => d.name).filter((n) => !page(n));
  assert.deepEqual(missing.filter((n) => !/^비전학부|^자유전공학부$/.test(n)), []);
});

test("보기 설정: 접었다 펼치기, 이상한 값은 모두 펼침", () => {
  const start = normalizeView(null);
  assert.deepEqual(start, { show: "left", folded: [], emptied: [] });
  const folded = toggleFold(start, "grades:2025-10");
  assert.ok(isFolded(folded, "grades:2025-10"));
  assert.ok(!isFolded(folded, "grades:2025-20"));
  assert.deepEqual(toggleFold(folded, "grades:2025-10"), start);
  assert.deepEqual(normalizeView({ show: "toString", folded: ["가", 3, null] }), { show: "left", folded: ["가"], emptied: [] });
  assert.equal(normalizeView({ show: "all" }).show, "all");
  // 남은 과목은 메인의 남은 학점처럼 수강 중인 과목을 빼고, 다시 들어야 하는 과목은 넣음
  const items = [["전필", "이수"], ["전필", "수강 중"], ["전필", "다시 듣기"], ["전선", ""]].map(([kind, status]) => ({ kind, status }));
  assert.deepEqual(Object.values(SHOWS).map(({ test: isShown }) => items.filter(isShown).length), [2, 1, 4]);
  assert.deepEqual(normalizeView({ folded: "가" }).folded, []);
});

test("메뉴: 하위 메뉴의 자리가 화면마다 겹치지 않고 비어 있지 않음", () => {
  for (const page of PAGES) {
    assert.ok(page.sections.length >= 2);
    assert.equal(new Set(page.sections.map((s) => s.id)).size, page.sections.length);
  }
});

test("비교과와 CUKI: 처음 값, 남은 만큼, 이상한 값", () => {
  const start = normalizeExtra(null);
  assert.deepEqual(getExtraRows(start).map((r) => r.left), [1, 1, 1, 150]);
  const some = normalizeExtra({ 민주시민: { done: 3 }, "CUKI 마일리지": { required: 100, done: 40 }, 창의인재: { required: -1, done: "많이" }, 엉뚱: { done: 1 } });
  assert.deepEqual(getExtraRows(some).map((r) => [r.done, r.required, r.left]), [[3, 1, 0], [0, 1, 1], [0, 1, 1], [40, 100, 60]]);
  assert.deepEqual(Object.keys(some), ["민주시민", "창의인재", "실용인", "CUKI 마일리지"]);
});

test("비교과 북마크가 보낸 것: 아는 항목의 숫자만 씀", () => {
  const items = [
    { name: "민주시민", required: 1, done: 3 },
    { name: "실용인", required: 1, done: "2" },
    { name: "CUKI 마일리지", required: 150, done: 200 },
    { name: "모르는 것", required: 1, done: 1 },
  ];
  assert.deepEqual(readExtraPayload({ items }).map((i) => [i.name, i.required, i.done]), [["민주시민", 1, 3], ["CUKI 마일리지", 150, 200]]);
  assert.deepEqual(readExtraPayload(null), []);
});

test("앱의 교과과정표 바로 보여 주기: 내 학과와 연도가 맞고, 과목이 없고, 일부러 비우지 않았을 때만", () => {
  const settings = { majorType: "double", guide: { year: "2022", major: MULTIMEDIA_MAJOR, second: "건축학과" } };
  const shown = addReadyItems([], settings, []);
  assert.equal(shown.length, TABLE_2022.length);
  assert.ok(shown.every((i) => i.major === MULTIMEDIA_MAJOR));
  assert.deepEqual(addReadyItems([], settings, [MULTIMEDIA_MAJOR]), []);
  assert.deepEqual(addReadyItems([], { ...settings, guide: { ...settings.guide, year: "2021" } }, []), []);
  assert.deepEqual(addReadyItems([], { ...settings, guide: null }, []), []);
  assert.deepEqual(addReadyItems([shown[0]], settings, []), [shown[0]]); // 이미 과목이 있으면 그대로
  assert.deepEqual(findEmptied(shown, [], settings), [MULTIMEDIA_MAJOR]);
  assert.deepEqual(findEmptied(shown, shown.slice(1), settings), []);

  // 주전공(멀티미디어 42)과 복수전공(컴퓨터공학 41) 둘 다 프리셋이 있을 때 합쳐서 83과목(복수전공은 복필·복선으로 변환)
  const bothReady = { majorType: "double", guide: { year: "2022", major: MULTIMEDIA_MAJOR, second: COMPUTER_MAJOR_2022 } };
  const bothShown = addReadyItems([], bothReady, []);
  assert.equal(bothShown.length, 83);
  assert.ok(bothShown.filter((i) => i.major === COMPUTER_MAJOR_2022).every((i) => i.kind === "복필" || i.kind === "복선"));
});

test("옛 예시 13과목만 저장돼 있으면 지워서 새 표가 보이게 함", () => {
  const codes = "U755310 U757311 U755311 U755314 U757302 U757306 U755312 U757309 U757305 U755313 U757308 U757307 U757303".split(" ");
  const old = codes.map((code) => makeItem({ grade: "3", term: "10", kind: "전선", code, name: `과목${code}`, credit: 2, major: MULTIMEDIA_MAJOR }));
  const other = makeItem({ grade: "1", term: "10", kind: "교필", name: "교양", credit: 2 });
  const reload = (curriculum) => parseBackup(makeBackup({ courses: [], curriculum })).curriculum.length;
  assert.equal(reload([...old, other]), 1);
  assert.equal(reload(old.map((item) => ({ ...item, major: undefined }))), 0); // 학과를 적지 않던 때 저장한 것
  assert.equal(reload(old.slice(1)), 12); // 고친 것은 그대로
  assert.equal(reload([{ ...old[0], subs: ["다른과목"] }, ...old.slice(1)]), 13);
});

test("표마다 연도가 다르면 내 입학 연도의 표만 고름", () => {
  const settings = { majorType: "double", guide: { year: "2022", major: MULTIMEDIA_MAJOR, second: "소프트웨어학부 컴퓨터공학전공" } };
  const head = "학년\t학기\t이수 구분\t교과목 번호\t교과 구분\t교과목명\t학점\t강의\t실습 실기";
  const makeTable = (title, year, row) => ({ title, year, text: `${head}\n${row}` });
  const old = "1\t1\t전선\t755001\t\t예시이해Ｉ\t2\t2\t"; // 2022년 표의 모양. 빈칸이 있음
  const now = "1\t1학기\t전공선택\tU755301\t\t예시콘텐츠\t3\t2\t2"; // 2026년 표의 모양
  const titles = ["예시학부 교과과정", "예시학부(멀티미디어전공) 교과과정", "예시학부(영상미디어전공) 교과과정"];
  const read = (years, use = settings, names = titles) =>
    readCurriculumPayload({ path: "/multimedia/1/subview.do", tables: names.map((title, i) => makeTable(title, years[i], years[i] === "2022" ? old : now)) }, use).tables;

  // 학부 공통만 2022년으로 검색한 화면
  const common = read(["2022", "2026", "2026"]);
  assert.deepEqual(common.map((t) => t.problem === ""), [true, false, false]);
  assert.deepEqual(common.map((t) => t.isOtherYear), [false, true, true]);
  assert.match(common[1].problem, /2022년으로 고르고 “검색”/); // 검색이 더 필요한 표
  assert.match(common[2].problem, /다른 전공/);
  assert.deepEqual(common[0].items.map((i) => [i.term, i.kind, i.credit]), [["10", "전선", 2]]);
  assert.deepEqual(read(["2022", "2022", "2026"]).map((t) => t.problem === ""), [true, true, false]);
  assert.deepEqual(read(["2026", "2026", "2026"]).map((t) => t.problem === ""), [false, false, false]);

  // 입학 연도를 안 골랐는데 연도가 섞여 있거나, 글자만 복사해서 연도가 없으면 직접 고르게 함
  assert.ok(read(["2022", "2026", "2026"], { ...settings, guide: null }).every((t) => t.problem));
  const noYear = read(["", "", ""], settings, ["학부 교과과정", "멀티미디어전공 교과과정", "영상미디어전공 교과과정"]);
  assert.match(noYear[0].problem, /몇 년 표인지/);
  assert.match(noYear[1].problem, /몇 년 표인지/);
  assert.match(noYear[2].problem, /다른 전공/);
});

// ---------- 통째로 복사해서 붙여 넣기 ----------

test("붙여 넣은 글이 무엇인지 알아냄", () => {
  const extra = readPaste(
    "홍길동(1234) 님\n민주시민\n최소 1개 프로그램 이수\n3개 이수\n창의인재\n최소 1개 프로그램 이수\n0개 이수\n종합 결과\n" +
      "졸업 전 CUKI 마일리지 점수의 총합이 150점 이상\n150점 / 1,200점 이수",
  );
  assert.deepEqual(extra, {
    extra: {
      items: [
        { name: "민주시민", required: 1, done: 3 },
        { name: "창의인재", required: 1, done: 0 },
        { name: "CUKI 마일리지", required: 150, done: 1200 },
      ],
    },
  });

  const grades = readPaste("2026학년도 2학기\n순번\t이수구분\t교과목명\t학점\t등급\n1\t전공필수\t예시과목\t3\tA+\n합계\t\t\t3\t");
  assert.equal(grades.grades.dsSgra211.length, 1);
  const [course] = parsePortalData(grades.grades).courses;
  assert.deepEqual(
    [course.year, course.term, course.name, course.credit, course.grade, course.area],
    ["2026", "20", "예시과목", 3, "A+", "주전공"],
  );

  const table = readPaste("메뉴\n예시학부(예시전공) 교과과정\n학년\t학기\t이수구분\t교과목명\t학점\n1\t1\t전필\t예시\t3\n바닥글");
  assert.equal(table.curriculum.tables[0].title, "예시학부(예시전공) 교과과정");
  assert.ok(!table.curriculum.tables[0].text.includes("바닥글"));
  assert.equal(table.curriculum.tables[0].year, "");
  const [copied] = readPaste("2022년 예시학부 교과과정\n학년\t학기\t이수구분\t교과목명\t학점\n1\t1\t전필\t예시\t3").curriculum.tables;
  assert.deepEqual([copied.year, copied.title], ["2022", "예시학부 교과과정"]);

  assert.equal(readPaste("아무 글"), null);
  assert.equal(readPaste("[1, 2"), null);
});

test("내 PC에서 가져온 성적과 비교과를 함께 읽음", async () => {
  const items = [{ name: "민주시민", required: 1, done: 2 }];
  const all = { app: "seowon-credit-all", version: 1, grades: { dsSgra211: [{ subjtNm: "예시과목" }] }, extra: { items } };
  const text = toAscii(all);
  assert.match(text, /^[ -~]+$/); // 클립보드에서 한글이 깨지지 않게 영문자만
  assert.deepEqual(readPaste(text), { grades: all.grades, extra: all.extra });
  assert.equal(readPaste(toAscii({ ...all, grades: null, extra: null })), null);

  const read = (code) => vm.runInNewContext(makeReader(code, "run"), {});
  const result = await read("const run = async () => { show(\"읽는 중\"); sendToApp({ message: { payload: 1 } }); };");
  assert.deepEqual({ ...result }, { payload: 1, note: "읽는 중" });
});

test("관리자 학번 확인과 API 접근 차단", async () => {
  assert.equal(isAdminId("202200001", "202200001"), true);
  assert.equal(isAdminId(" 202200002 ", "202200001, 202200002"), true);
  assert.equal(isAdminId("202299999", "202200001"), false);
  assert.equal(isAdminId("", "202200001"), false);
  assert.equal(isAdminId("202200001", ""), false);

  const prev = process.env.ADMIN_ID;
  try {
    delete process.env.ADMIN_ID;
    const unconfigured = await adminPost(
      new Request("https://seowon-credit-planner.vercel.app/api/admin", {
        method: "POST",
        headers: { origin: "https://seowon-credit-planner.vercel.app" },
        body: JSON.stringify({ id: "202200001", password: "pw" }),
      }),
    );
    assert.equal(unconfigured.status, 503);

    process.env.ADMIN_ID = "202200001";
    const crossOrigin = await adminPost(
      new Request("https://seowon-credit-planner.vercel.app/api/admin", {
        method: "POST",
        headers: { origin: "https://evil.example" },
        body: JSON.stringify({ id: "202200001", password: "pw" }),
      }),
    );
    assert.equal(crossOrigin.status, 403);

    const notAdmin = await adminPost(
      new Request("https://seowon-credit-planner.vercel.app/api/admin", {
        method: "POST",
        headers: { origin: "https://seowon-credit-planner.vercel.app" },
        body: JSON.stringify({ id: "202299999", password: "pw" }),
      }),
    );
    assert.equal(notAdmin.status, 403);
    assert.deepEqual(await notAdmin.json(), { error: "notAdmin" });
  } finally {
    if (prev === undefined) delete process.env.ADMIN_ID;
    else process.env.ADMIN_ID = prev;
  }

  assert.match(describeAdminError({ error: "notAdmin" }), /관리자로 등록된 학번/);
  const targets = getAdminCurriculumTargets({
    majorType: "double",
    guide: { year: "2022", major: "미디어콘텐츠학부 멀티미디어전공", second: "소프트웨어학부 컴퓨터공학전공" },
  });
  assert.deepEqual(targets.map((t) => t.path), ["/multimedia/9647/subview.do", "/computer/9992/subview.do"]);
});

test("관리자 포털·SEMS+·교과과정표 읽기 모의 시험", async () => {
  // 작은 테스트용 RSA 키(p=257자리 대신 128비트 소수 곱)로 PKCS#1 v1.5 암·복호화 검증
  const p = 170141183460469231731687303715884105757n;
  const q = 170141183460469231731687303715884105773n;
  const n = p * q;
  const e = 65537n;
  const phi = (p - 1n) * (q - 1n);
  // 확장 유클리드 호제법으로 개인키 d 계산
  let [oldR, r, oldS, s] = [e, phi, 1n, 0n];
  while (r !== 0n) {
    const quotient = oldR / r;
    [oldR, r] = [r, oldR - quotient * r];
    [oldS, s] = [s, oldS - quotient * s];
  }
  const d = ((oldS % phi) + phi) % phi;
  const modPow = (base, exp, mod) => {
    let out = 1n;
    let b = base % mod;
    let k = exp;
    while (k > 0n) {
      if (k & 1n) out = (out * b) % mod;
      k >>= 1n;
      b = (b * b) % mod;
    }
    return out;
  };
  const cipherHex = lockRsa("pw123!", n.toString(16), e.toString(16));
  const plainHex = modPow(BigInt(`0x${cipherHex}`), d, n).toString(16).padStart(cipherHex.length, "0");
  const plainBuf = Buffer.from(plainHex, "hex");
  assert.equal(plainBuf[0], 0x00);
  assert.equal(plainBuf[1], 0x02);
  const sep = plainBuf.indexOf(0x00, 2);
  assert.equal(plainBuf.subarray(sep + 1).toString("utf8"), "pw123!");

  // 1) 포털 성적 모의 응답(학번·점수는 제외하고 필요한 칸만 남는지 확인)
  const portalSend = async (_host, method, path) => {
    if (path === "/por/ln") return { status: 200, setCookies: ["JSESSIONID=a; Path=/"], text: "" };
    if (path === "/por/lgin" && method === "POST") return { status: 302, location: "/por/mn", setCookies: [], text: "" };
    if (path === "/por/mn") return { status: 200, setCookies: [], text: "" };
    if (path.startsWith("/com/SsoCtr/ssoLogin.do")) return { status: 200, setCookies: [], text: "" };
    if (path.includes("findGradeTotalDtlsStuList.do")) {
      return { status: 200, setCookies: [], text: JSON.stringify({ dsSgra251: [{ syy: "2022", smtCd: "10", acqsCdt: "3" }] }) };
    }
    if (path.includes("findGradeMastrDtlsStuList.do")) {
      return {
        status: 200,
        setCookies: [],
        text: JSON.stringify({
          dsSgra211: [{ studNo: "202200001", score: 99, subjtCd: "755013", subjtNm: "웹개발", cmpsjCdt: 3, cmpsjGradeGrdCd: "A+", cmpsjDivCd: "01" }],
        }),
      };
    }
    throw new SchoolError("changed", path, 404);
  };
  const grades = await readGrades("202200001", "pw", portalSend);
  assert.equal(grades.schoolCredits, 3);
  assert.equal("studNo" in grades.dsSgra211[0], false);
  assert.equal(grades.dsSgra211[0].subjtNm, "웹개발");

  // 2) SEMS+ 비교과 모의 응답
  const semsSend = async (_host, _method, path) => {
    if (path.endsWith("loginView.do")) {
      return { status: 200, setCookies: ["JSESSIONID=b; Path=/"], text: '<form id="submitForm"><input name="usrId" value=""/><input name="token" value=""/></form>' };
    }
    if (path.endsWith("rsaData.do")) {
      return { status: 200, setCookies: [], text: JSON.stringify({ RSAModulus: n.toString(16), RSAExponent: e.toString(16) }) };
    }
    if (path.endsWith("loginSeowon.do")) {
      return { status: 200, setCookies: [], text: JSON.stringify({ success: true, forwardUrl: "/client/main.do", menu: "M1" }) };
    }
    if (path === "/client/main.do") return { status: 200, setCookies: [], text: "" };
    if (path.endsWith("myNcrCerti/mainView.do")) {
      return {
        status: 200,
        setCookies: [],
        text: "<div>민주시민 최소 1개 프로그램 이수 2개 이수 CUKI 마일리지 점수의 총합이 150점 이상 150점 / 210점</div>",
      };
    }
    throw new SchoolError("changed", path, 404);
  };
  const extra = await readExtra("202200001", "pw", semsSend);
  assert.deepEqual(extra.items, [
    { name: "민주시민", required: 1, done: 2 },
    { name: "CUKI 마일리지", required: 150, done: 210 },
  ]);

  // 3) 교과과정표 302 이동 및 글자 정리 모의 응답
  const makeCourseHtml = (year, rowHtml) => `
    <form method="post" action="/sbj/multimedia/45/list.do">
      <input type="hidden" name="layout" value="abc%3D" />
      <label for="findYear">멀티미디어학부 교과과정 검색할 년도 선택</label>
      <select name="findYear">
        <option value="2026" ${year === "2026" ? "selected" : ""}>2026년</option>
        <option value="2022" ${year === "2022" ? "selected" : ""}>2022년</option>
      </select>
      <table><tr><th>학년</th><th>학기</th><th>이수구분</th><th>교과목명</th><th>학점</th></tr>${rowHtml}</table>
    </form>`;
  const courseSend = async (_host, method, path) => {
    if (method === "GET" && path === "/multimedia/9647/subview.do") {
      return { status: 200, setCookies: [], text: makeCourseHtml("2026", "<tr><td>1</td><td>1학기</td><td>전선</td><td>신규과목</td><td>3</td></tr>") };
    }
    if (method === "POST" && path === "/sbj/multimedia/45/list.do") {
      return { status: 302, location: "https://www.seowon.ac.kr/multimedia/9647/subview.do?enc=123", setCookies: [], text: "" };
    }
    if (method === "GET" && path === "/multimedia/9647/subview.do?enc=123") {
      return { status: 200, setCookies: [], text: makeCourseHtml("2022", "<tr><td>2</td><td>1</td><td>전필</td><td>ＨＴＭＬ５&amp;ＣＳＳ３ＩＩ</td><td>3</td></tr>") };
    }
    throw new SchoolError("changed", path, 404);
  };
  const foundCourses = await readCourses("/multimedia/9647/subview.do", "2022", courseSend, 0);
  assert.equal(foundCourses.tables.length, 1);
  assert.match(foundCourses.tables[0].text, /HTML5&CSS3\uff29\uff29|HTML5&CSS3/);
});

test("2022년 컴퓨터공학 프리셋과 전 학과 자동 교과과정표 가져오기", async () => {
  const comp = findCurriculum(COMPUTER_MAJOR_2022, "2022");
  assert.equal(comp.items.length, 41);
  assert.ok(comp.items.every((raw) => makeItem(raw)));
  assert.equal(new Set(comp.items.map((i) => i.code)).size, 41);

  assert.equal(isAllowedCurriculumPath("/computer/9992/subview.do"), true);
  assert.equal(isAllowedCurriculumPath("/koredu/3005/subview.do"), true);
  assert.equal(isAllowedCurriculumPath("/por/ln"), false);

  const badPath = await curriculumGet(new Request("https://seowon-credit-planner.vercel.app/api/curriculum?path=/por/ln&year=2022"));
  assert.equal(badPath.status, 400);
  const badYear = await curriculumGet(new Request("https://seowon-credit-planner.vercel.app/api/curriculum?path=/computer/9992/subview.do&year=1999"));
  assert.equal(badYear.status, 400);

  const payload = {
    path: "/multimedia/9647/subview.do",
    tables: [
      { title: "멀티미디어학부 교과과정", year: "2022", text: "학년\t학기\t이수구분\t교과목명\t학점\n1\t1\t전선\t공통과목\t3" },
      { title: "미디어콘텐츠학부(멀티미디어전공) 교과과정", year: "2022", text: "학년\t학기\t이수구분\t교과목명\t학점\n2\t1\t전필\t멀티과목\t3" },
      { title: "미디어콘텐츠학부(영상미디어전공) 교과과정", year: "2022", text: "학년\t학기\t이수구분\t교과목명\t학점\n2\t1\t전필\t영상과목\t3" },
    ],
  };
  const primary = extractAutoItems(payload, MULTIMEDIA_MAJOR, "2022", false);
  assert.equal(primary.needsPick, false);
  assert.deepEqual(primary.items.map((i) => [i.name, i.kind, i.major]), [
    ["공통과목", "전선", MULTIMEDIA_MAJOR],
    ["멀티과목", "전필", MULTIMEDIA_MAJOR],
  ]);

  const doubleVideo = extractAutoItems(payload, "미디어콘텐츠학부 영상미디어전공", "2022", true);
  assert.deepEqual(doubleVideo.items.map((i) => [i.name, i.kind]), [
    ["공통과목", "복선"],
    ["영상과목", "복필"],
  ]);

  const ambiguous = extractAutoItems(payload, "미디어콘텐츠학부", "2022", false);
  assert.deepEqual(ambiguous, { items: null, needsPick: true });

  const fetched = await fetchCurriculumForMajor("국어교육과", "2024", async (url) => {
    assert.equal(url, "/api/curriculum?path=%2Fkoredu%2F3005%2Fsubview.do&year=2024");
    return { ok: true, json: async () => ({ path: "/koredu/3005/subview.do", tables: [] }) };
  });
  assert.equal(fetched.payload.path, "/koredu/3005/subview.do");
});

test("문의하기: 비었거나 잘못된 주소면 숨기고, 복사하는 글에는 화면과 문제만", () => {
  const form = "https://docs.google.com/forms/d/e/abc/viewform";
  assert.equal(checkContactUrl(form), form);
  assert.equal(checkContactUrl("https://forms.gle/abc"), "https://forms.gle/abc");
  for (const bad of ["", "forms.gle/abc", "http://forms.gle/abc", "javascript:alert(1)", "https://docs.google.com/forms/d/abc/edit"]) {
    assert.equal(checkContactUrl(bad), "");
  }
  assert.ok(CONTACT_URL === "" || checkContactUrl(CONTACT_URL) === CONTACT_URL); // 넣은 주소가 틀리면 여기서 걸림
  assert.equal(makeReport("교과과정표", "교과과정표를 찾지 못했어요."), "화면: 교과과정표\n문제: 교과과정표를 찾지 못했어요.");
});
