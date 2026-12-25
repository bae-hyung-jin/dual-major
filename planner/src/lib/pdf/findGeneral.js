// 안내서의 "교양교육 이수 체계" 표 읽기. 입학 연도에 따라 표가 여러 개 있음.
// 결과: [{ from, to, courses: [{ name, credit, area, field, marks }] }] (예전 것부터. to가 null이면 "입학자부터" 계속)
//   field = 기초학업(계열)의 계열("인문·사회과학"), 다른 영역은 ""
//   marks = { 사범대: "must" | "choose" | "depends" | "none", ... }
import { GE_AREAS } from "../../data/constants.js";

const squeeze = (text) => text.replace(/\s/g, "");
const GROUPS = ["사범대", "일반대", "미래대", "국제대"];

export function findGeneral(pages) {
  const versions = [];
  let title = null;
  for (const { parts } of pages) {
    for (const part of parts) {
      if (!part.table) {
        title = readTitle(part.text) ?? title;
        continue;
      }
      const courses = title && readTable(part.table);
      if (courses?.length > 0) {
        // 부록(별표)에 같은 표가 한 번 더 있어서 처음 것만 씀
        if (!versions.some((v) => v.from === title.from)) versions.push({ ...title, courses });
        title = null;
      }
    }
  }
  return versions.sort((a, b) => a.from.localeCompare(b.from));
}

// "2018학년도 교양교육 이수 체계(2018~2022학년도 입학자 적용)", "…(2024학년도 입학자부터 적용)"
function readTitle(text) {
  const match = squeeze(text).match(/교양교육이수체계\((20\d\d)(?:학년도)?(?:[~∼～–-](20\d\d)(?:학년도)?)?입학자(부터)?/);
  if (!match) return null;
  return { from: match[1], to: match[3] ? null : match[2] || match[1] };
}

function readTable({ rows }) {
  const titles = rows[0].map((cell) => squeeze(cell.text));
  const column = (pattern) => titles.findIndex((title) => pattern.test(title));
  const area = column(/^대영역/);
  const field = column(/^소영역/);
  const name = column(/^교과목명/);
  const credit = column(/^학점/);
  if (area < 0 || name < 0 || credit < 0) return null;
  const groups = GROUPS.map((group) => [group, column(new RegExp(`^${group}`))]).filter(([, c]) => c >= 0);

  return rows.slice(1).flatMap((row) => {
    const geArea = GE_AREAS.find((a) => squeeze(row[area].text).startsWith(a));
    const value = squeeze(row[credit].text);
    // "이수학점" 같은 합계 줄은 이름 칸까지 합쳐져 있고, 균형교양은 과목명이 따로 없음
    if (!geArea || row[name] === row[area] || row[name] === row[credit] || !/^\d$/.test(value)) return [];
    return [{
      name: row[name].text.trim(),
      credit: Number(value),
      area: geArea,
      field: geArea === "기초학업(계열)" && field >= 0 ? row[field].text.trim() : "",
      marks: Object.fromEntries(groups.map(([group, c]) => [group, readMark(row[c].text)])),
    }];
  });
}

// "O" → 꼭 들음, "-" → 안 들음, "O *문예체대 ×" → 학과에 따라 다름, 나머지("자기 계열의 1과목…", "2") → 골라 들음
function readMark(text) {
  const value = squeeze(text);
  if (/^[-–−×]?$/.test(value)) return "none";
  if (/^[O○]$/.test(value)) return "must";
  return /^[O○]/.test(value) ? "depends" : "choose";
}

const getGroup = ({ name, total }) => {
  if (/culture/i.test(name)) return "국제대";
  if (total === 140) return "사범대"; // 졸업 140학점은 사범대학뿐
  return total === 120 ? "미래대" : "일반대";
};

// 고른 입학 연도와 학과가 들을 교양필수 과목: [{ name, credit, area, field, need: "must" | "choose" }].
// 2017년 이전처럼 그 연도의 표가 없으면 null
export function pickGeneral(versions, year, department) {
  const version = versions.findLast((v) => v.from <= year && (v.to === null || year <= v.to));
  if (!version) return null;

  // 국제대 칸은 2026년 표부터 있어서, 없으면 다른 연도의 표에서 찾음
  const group = getGroup(department);
  const getMark = (course) =>
    course.marks[group] ??
    versions.flatMap((v) => v.courses).find((c) => c.name === course.name && c.marks[group])?.marks[group] ??
    course.marks.일반대;
  // "학과에 따라 다름"이 한 번이라도 적힌 과목(영어회화Ⅰ). 2026년 표에는 표 아래 글로만 적혀 있음
  const varies = new Set(versions.flatMap((v) => v.courses).filter((c) => c.marks[group] === "depends").map((c) => c.name));

  return GE_AREAS.flatMap((area) => {
    const required = department.geRequired[area];
    const list = version.courses.filter((c) => c.area === area && getMark(c) !== "none");
    if (!required || list.length === 0) return [];
    // 꼭 들을 과목은 학점 합계가 필요 학점과 딱 맞을 때만 "필수"로 봄. 안 맞으면 골라 듣는 것으로 둠
    const isExact = (courses) =>
      courses.every((c) => getMark(c) !== "choose") && courses.reduce((sum, c) => sum + c.credit, 0) === required;
    const fixed = list.filter((c) => !varies.has(c.name));
    const must = isExact(list) ? list : isExact(fixed) ? fixed : null;
    return (must ?? list).map(({ name, credit, field }) => ({ name, credit, area, field, need: must ? "must" : "choose" }));
  });
}
