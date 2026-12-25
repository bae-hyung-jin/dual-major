// PDF 표 읽기 테스트. 진짜 PDF 대신 글자 위치와 선을 직접 만들어서 넣음. 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeCourse, suggestGeArea } from "../src/lib/course.js";
import { cleanGuide, getGuides, getGuideToCheck } from "../src/lib/guide.js";
import { cleanGeneral, compareGeneral, fillGeAreas, getGeneralLeft } from "../src/lib/general.js";
import { analyzePages } from "../src/lib/pdf/analyze.js";
import { pickGeneral } from "../src/lib/pdf/findGeneral.js";
import { APP_GUIDE } from "../src/data/guide.js";
import { packGuide, unpackGuide } from "../src/lib/guideData.js";
import { addDivisions, applyRequirement } from "../src/lib/pdf/findRequirements.js";

const WIDTH = 70;
const HEIGHT = 20;
const text = (value, x, y) => ({ text: value, x, y, left: x - value.length * 4, right: x + value.length * 4, size: 8 });

// 칸 글자들 → 표가 있는 한 쪽. "<"는 왼쪽 칸과, "^"는 윗 칸과 합쳐진 칸 (사이에 선을 안 그음)
function makePage(rows, { title, number = 1 } = {}) {
  const top = 100;
  const left = 50;
  const texts = title ? [text(title, 150, 60)] : [];
  const lines = { across: [], down: [] };
  rows.forEach((row, r) => {
    const y = top + r * HEIGHT;
    row.forEach((cell, c) => {
      const x = left + c * WIDTH;
      if (cell && cell !== "<" && cell !== "^") texts.push(text(cell, x + WIDTH / 2, y + HEIGHT / 2));
      if (cell !== "^") lines.across.push({ at: y, from: x, to: x + WIDTH });
      if (cell !== "<") lines.down.push({ at: x, from: y, to: y + HEIGHT });
    });
  });
  const right = left + rows[0].length * WIDTH;
  const bottom = top + rows.length * HEIGHT;
  lines.across.push({ at: bottom, from: left, to: right });
  lines.down.push({ at: right, from: top, to: bottom });
  return { number, texts, lines };
}

test("교과과정표: 합쳐진 학년 칸, 합계 줄, 못 읽은 학점", () => {
  const page = makePage([
    ["학년", "학기", "이수구분", "과목명", "학점"],
    ["1", "1", "전필", "디자인기초", "3"],
    ["^", "2", "전선", "웹기초", "2"],
    ["2", "1", "전선", "영상제작", ""],
    ["합계", "<", "<", "<", "5"],
  ]);
  const { kind, courses } = analyzePages([page]);
  assert.equal(kind, "courses");
  assert.deepEqual(
    courses.map((c) => [c.grade, c.term, c.kind, c.name, c.credit]),
    [
      ["1", "10", "전필", "디자인기초", "3"],
      ["1", "20", "전선", "웹기초", "2"],
      ["2", "10", "전선", "영상제작", ""], // 짐작하지 않고 비워 둠
    ],
  );
});

const GUIDE = [
  ["학과(부)", "<", "졸업학점", "교양", "<", "<", "단수전공", "일반복수"],
  ["^", "^", "^", "중점교양", "균형교양", "최소이수학점", "계", "^"],
  ["가학부", "나전공", "130", "9", "19이상", "40", "70", "36"],
  ["^", "다전공", "130", "9", "19이상", "40", "60", "36"],
  ["", "라학과", "130", "9", "19이상", "40", "60", "-"],
  ["마학과", "<", "", "9", "19이상", "40", "60", "36"],
];

test("안내서: 입학 연도마다 학과별 학점, 합쳐진 학부 칸, 빈칸은 null", () => {
  const { kind, years } = analyzePages([
    makePage(GUIDE, { title: "나. 2021학년도 입학자" }),
    makePage(GUIDE.slice(0, 3), { title: "가. 2022학년도 입학자", number: 2 }),
  ]);
  assert.equal(kind, "requirements");
  assert.deepEqual(years.map((y) => [y.year, y.departments.length]), [["2022", 1], ["2021", 4]]);
  const rows = years[1].departments;
  assert.deepEqual(rows.map((d) => d.name), ["가학부 나전공", "가학부 다전공", "라학과", "마학과"]);
  assert.deepEqual(rows.map((d) => [d.total, d.general, d.single, d.double]), [
    [130, 40, 70, 36], [130, 40, 60, 36], [130, 40, 60, null], [null, 40, 60, 36],
  ]);
  assert.equal(rows[0].geRequired.균형교양, 19);
});

test("안내서 값을 졸업 요건에 넣기: 빈칸은 지금 값 그대로", () => {
  const settings = {
    majorType: "double",
    required: { 총학점: 130, 주전공: 36, 복수전공: 36, 단일전공: 60, 교양: 40 },
    geRequired: { 중점교양: 9 },
  };
  const major = { total: null, general: 25, single: 65, double: 50, geRequired: { 중점교양: 7 } };
  const result = applyRequirement(settings, major, { double: 42 });
  assert.deepEqual(result.required, { 총학점: 130, 주전공: 50, 복수전공: 42, 단일전공: 65, 교양: 25 });
  assert.deepEqual(result.geRequired, { 중점교양: 7 });
  assert.equal(applyRequirement(settings, major, null).majorType, "single");
  assert.equal(settings.required.주전공, 36); // 원래 설정은 안 바뀜
});

test("읽을 수 없는 PDF: 글자가 없는 스캔, 상관없는 글", () => {
  const empty = { number: 1, texts: [], lines: { across: [], down: [] } };
  assert.equal(analyzePages([empty]).kind, "scan");
  const words = Array.from({ length: 30 }, (_, i) => text("그냥 적은 글이에요", 150, 50 + i * 15));
  assert.equal(analyzePages([{ ...empty, texts: words }]).kind, "unknown");
});

test("안내서 주소: 이번 학기와 지난 학기", () => {
  const codes = (date) => getGuides(new Date(date)).map((g) => g.url.match(/cg\/(\d+)\//)[1]);
  assert.deepEqual(codes("2026-10-01"), ["20262", "20261"]);
  assert.deepEqual(codes("2027-01-15"), ["20262", "20261"]); // 1학기 안내서는 2월에 나옴
  assert.deepEqual(codes("2027-04-01"), ["20271", "20262"]);
});

test("새 학기에 다시 확인하라고 알리기: 채운 적이 있고 새 안내서가 나올 때만", () => {
  const record = { from: "pdf", semester: "20262", year: "2022", major: "가학과", second: "", general: null };
  const check = (date, r = record) => getGuideToCheck(r, "20261", new Date(date))?.semester ?? null;
  assert.equal(check("2026-12-25"), null);
  assert.equal(check("2027-01-31T12:00"), null);
  assert.equal(check("2027-02-10"), "20271");
  assert.equal(check("2027-08-10"), "20272");
  assert.equal(check("2027-08-10", { ...record, semester: "20272" }), null);
  assert.equal(check("2027-08-10", null), null);
  // 앱에 든 안내서로 채운 사람에게는 앱의 데이터가 새로워졌을 때만 알림
  const app = { ...record, from: "app" };
  assert.equal(check("2027-08-10", app), null);
  assert.deepEqual(getGuideToCheck(app, "20271", new Date("2027-02-10")).inApp, true);
  assert.deepEqual(cleanGuide(record), record);
  assert.equal(cleanGuide({ ...record, semester: "이상함" }), null);
  assert.equal(cleanGuide(undefined), null);
});

test("안내서 표지에서 학기 읽기", () => {
  const cover = { number: 1, texts: [text("2026학년도", 100, 50), text("1학기", 160, 50)], lines: { across: [], down: [] } };
  const page = makePage(GUIDE, { title: "가. 2026학년도 입학자", number: 2 });
  assert.equal(analyzePages([cover, page]).semester, "20261");
  assert.equal(analyzePages([page]).semester, null);
});

test("2024학년도부터 바뀐 교양: 융합 과목 분류, 사고와표현Ⅱ는 교양선택이면 균형교양", () => {
  assert.equal(suggestGeArea("AI 혁명", "교양필수"), "기초학업(융합)");
  assert.equal(suggestGeArea("인문학적사고", "교양필수"), "기초학업(융합)");
  assert.equal(suggestGeArea("비판적사고", "교양필수"), "기초학업(계열)");
  assert.equal(suggestGeArea("사고와표현Ⅱ-말하기", "교양필수"), "기초학업(공통)");
  assert.equal(suggestGeArea("사고와표현Ⅱ-말하기", "교양선택"), "균형교양");
});

const GENERAL = [
  ["구분", "대영역", "소영역", "교과목명", "학점", "사범대", "일반대1)", "미래대"],
  ["교양필수", "중점교양", "인성", "드림프로젝트", "2", "-", "O", "-"],
  ["^", "^", "^", "사회봉사Ⅰ", "1", "O", "O", "-"],
  ["^", "기초학업(공통)", "소통", "사고와표현Ⅰ", "2", "O", "O", "-"],
  ["^", "^", "^", "영어회화Ⅰ", "2", "-", "O*문예체대×", "-"],
  ["^", "기초학업(융합)", "융합", "AI혁명", "2", "-", "2", "-"],
  ["^", "^", "^", "융합의탄생", "2", "-", "2", "-"],
  ["^", "이수학점", "<", "<", "<", "3", "9", "0"],
];

test("안내서의 교양 과목표: 학과마다 필수와 골라 듣기 나누기", () => {
  const old = GENERAL.filter((row) => !/혁명|탄생/.test(row[3]) && row[1] !== "기초학업(융합)");
  const { general } = analyzePages([
    makePage(old, { title: "교양교육 이수 체계(2018~2023학년도 입학자 적용)" }),
    makePage(GENERAL, { title: "교양교육 이수 체계(2024학년도 입학자부터 적용)", number: 2 }),
    makePage(GUIDE, { title: "가. 2026학년도 입학자", number: 3 }),
  ]);
  assert.deepEqual(general.map((v) => [v.from, v.to]), [["2018", "2023"], ["2024", null]]);

  const ge = (중점교양, 공통, 융합) => ({ 중점교양, "기초학업(공통)": 공통, "기초학업(융합)": 융합, "기초학업(계열)": 0, 균형교양: 19 });
  const pick = (year, name, total, geRequired) =>
    pickGeneral(general, year, { name, total, geRequired })?.map((c) => `${c.name} ${c.need}`);
  assert.deepEqual(pick("2026", "가학과", 130, ge(3, 4, 2)), [
    "드림프로젝트 must", "사회봉사Ⅰ must", "사고와표현Ⅰ must", "영어회화Ⅰ must", "AI혁명 choose", "융합의탄생 choose",
  ]);
  // 문화예술체육대학: 공통이 2학점이라 "학과에 따라 다름"인 영어회화가 빠짐
  assert.deepEqual(pick("2024", "나학과", 130, ge(3, 2, 2))[2], "사고와표현Ⅰ must");
  assert.equal(pick("2024", "나학과", 130, ge(3, 2, 2)).includes("영어회화Ⅰ must"), false);
  assert.deepEqual(pick("2024", "다교육과", 140, ge(1, 2, 0)), ["사회봉사Ⅰ must", "사고와표현Ⅰ must"]);
  assert.deepEqual(pick("2024", "비전학부", 120, ge(0, 0, 0)), []);
  assert.equal(pick("2017", "가학과", 130, ge(0, 0, 0)), undefined);
  assert.deepEqual(compareGeneral(general[0].courses, general[1].courses), ["기초학업(융합)에 새로 생김: AI혁명, 융합의탄생"]);
  assert.deepEqual(compareGeneral(general[1].courses, general[1].courses), []);
});

test("남은 교양필수와 대영역 채우기", () => {
  const list = [
    { name: "드림프로젝트", credit: 2, area: "중점교양", field: "", need: "must" },
    { name: "사회봉사Ⅰ", credit: 1, area: "중점교양", field: "", need: "must" },
    { name: "새융합과목", credit: 2, area: "기초학업(융합)", field: "", need: "choose" },
    { name: "AI혁명", credit: 2, area: "기초학업(융합)", field: "", need: "choose" },
  ];
  const make = (name, credit, grade) => makeCourse({ name, credit, grade, area: "교양필수" });
  const courses = fillGeAreas([make("새 융합과목", 2, "A"), make("드림프로젝트", 2, "F"), make("사회봉사Ⅰ", 1, "")], list);
  assert.equal(courses[0].geArea, "기초학업(융합)");
  const left = getGeneralLeft(list, courses, { 중점교양: 3, "기초학업(융합)": 4 });
  assert.deepEqual(left.map((g) => [g.area, g.left, g.courses.map((c) => c.name + (c.taking ? "*" : "")).join()]), [
    ["중점교양", 3, "드림프로젝트,사회봉사Ⅰ*"],
    ["기초학업(융합)", 2, "AI혁명"],
  ]);
  assert.deepEqual(cleanGeneral(list), list);
  assert.equal(cleanGeneral(undefined), null);
  assert.deepEqual(cleanGeneral([{ name: "이상함" }, null]), []);
});

test("앱에 든 안내서: 연도와 학과가 빠짐없음, 줄였다 풀어도 그대로, 교양필수 합계", () => {
  const newest = Number(APP_GUIDE.semester.slice(0, 4)); // 새 안내서로 바꿔도 맞도록 숫자를 정해 두지 않음
  APP_GUIDE.years.forEach(({ year, departments }, i) => {
    assert.equal(Number(year), newest - i);
    assert.ok(departments.length >= 30, `${year}년 학과가 ${departments.length}개뿐`);
  });
  assert.ok(APP_GUIDE.years.length >= 10);
  assert.deepEqual(unpackGuide(packGuide(APP_GUIDE)), APP_GUIDE);
  const major = APP_GUIDE.years.find((y) => y.year === "2022").departments.find((d) => d.name.endsWith("멀티미디어전공"));
  assert.deepEqual([major.total, major.general, major.single, major.double], [130, 40, 70, 36]);
  const list = pickGeneral(APP_GUIDE.general, "2022", major).filter((c) => c.area === "중점교양");
  assert.equal(list.reduce((sum, c) => sum + c.credit, 0), 9);
});

test("전공을 안 정한 학생을 위한 학부: 전공 학점이 모두 같을 때만 더함", () => {
  const names = (year) => {
    const { departments } = APP_GUIDE.years.find((y) => y.year === year);
    const all = addDivisions(departments);
    assert.equal(new Set(all.map((d) => d.name)).size, all.length);
    return all.slice(departments.length).map((d) => d.name).sort();
  };
  assert.deepEqual(names("2025"), ["경영학부", "경찰학부", "레저스포츠학부", "미디어콘텐츠학부", "비전학부", "사회복지학부", "호텔외식조리학부"].sort());
  assert.ok(!names("2023").includes("경영학부")); // 안내서에 이미 학부로 있음
  assert.ok(!names("2018").includes("국제학부")); // 전공마다 학점이 다름
  const media = addDivisions(APP_GUIDE.years.find((y) => y.year === "2026").departments).find((d) => d.name === "미디어콘텐츠학부");
  assert.deepEqual([media.total, media.general, media.single, media.double], [130, 40, 70, 36]);
});
