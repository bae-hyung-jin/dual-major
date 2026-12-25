// 앱에 들어 있는 안내서 데이터(src/data/guide.json)를 줄이고 푸는 곳. 숫자가 같은 학과와 과목을 한 줄에 모음
// 학과 줄: [연도들, 졸업학점, 교양, 대영역 5개, 단일전공, 복수전공, 이름들]
// 과목 줄: [학점, 대영역 번호, 소영역, 단과대학별 표시(m 필수, c 선택, d 학과마다 다름, n 없음), 이름들]
import { GE_AREAS } from "../data/constants.js";

const GROUPS = ["사범대", "일반대", "미래대", "국제대"];
const MARKS = { m: "must", c: "choose", d: "depends", n: "none" };

// [값들, 이름] 목록에서 값이 같은 것끼리 이름을 모음
function groupNames(list) {
  const groups = new Map();
  for (const [values, name] of list) {
    const key = JSON.stringify(values);
    if (!groups.has(key)) groups.set(key, [...values, []]);
    groups.get(key).at(-1).push(name);
  }
  return [...groups.values()];
}

export function packGuide({ semester, years, general }) {
  const rows = new Map(); // 학과 이름과 숫자가 모두 같은 연도끼리 먼저 모음
  for (const { year, departments } of years) {
    for (const d of departments) {
      const values = [d.total, d.general, GE_AREAS.map((area) => d.geRequired[area]), d.single, d.double];
      const key = JSON.stringify([d.name, values]);
      const row = rows.get(key) ?? { name: d.name, values, years: [] };
      row.years.push(year);
      rows.set(key, row);
    }
  }
  return {
    semester,
    departments: groupNames([...rows.values()].map((row) => [[row.years.join(" "), ...row.values], row.name])),
    general: general.map(({ from, to, courses }) => [
      from, to, groupNames(courses.map((c) => [
        [c.credit, GE_AREAS.indexOf(c.area), c.field, GROUPS.map((group) => c.marks[group]?.[0] ?? "").join("")], c.name,
      ])),
    ]),
  };
}

export function unpackGuide({ semester, departments, general }) {
  const years = [...new Set(departments.flatMap(([list]) => list.split(" ")))].sort().reverse();
  const toDepartments = ([, total, credits, ge, single, double, names]) =>
    names.map((name) => ({
      name, total, general: credits, geRequired: Object.fromEntries(GE_AREAS.map((area, i) => [area, ge[i]])), single, double,
    }));
  const toCourses = ([credit, area, field, marks, names]) =>
    names.map((name) => ({
      name, credit, area: GE_AREAS[area], field, marks: Object.fromEntries([...marks].map((mark, i) => [GROUPS[i], MARKS[mark]])),
    }));
  return {
    semester,
    years: years.map((year) => ({
      year,
      departments: departments.filter(([list]) => list.split(" ").includes(year)).flatMap(toDepartments),
    })),
    general: general.map(([from, to, rows]) => ({ from, to, courses: rows.flatMap(toCourses) })),
  };
}
