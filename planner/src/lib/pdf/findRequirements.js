// 학교 「강의시간표」 안내서의 "학과별 최소 이수학점" 표 읽기. 입학 연도마다 표가 하나씩 있음.
// 결과: [{ year, departments: [{ name, total, general, geRequired, single, double }] }] (최근 연도부터)
// 표에 값이 없는 칸은 null
import { GE_AREAS } from "../../data/constants.js";

const squeeze = (text) => text.replace(/\s/g, "");

// 제목을 위에서 아래로 이은 글자("교양>중점교양") → 값의 이름
const FIELDS = [
  ["name", /^학과/],
  ["total", /^졸업학점/],
  ["중점교양", /^교양>중점/],
  // 안내서에 "기초학엄"이라는 오타가 있어서 괄호 안의 글자로 알아봄
  ["기초학업(공통)", /^교양>기초.*공통/],
  ["기초학업(융합)", /^교양>기초.*융합/],
  ["기초학업(계열)", /^교양>기초.*계열/],
  ["균형교양", /^교양>균형/],
  ["general", /^교양>(최소이수|계)/],
  ["single", /^단수전공.*>계/],
  ["teacherDouble", /^교직복수.*>계/],
  ["double", /^일반복수/],
];

export function findRequirements(pages) {
  const byYear = new Map();
  let years = [];
  let lastGroup = ""; // 앞쪽에서 이어지는 학부 이름
  for (const { parts } of pages) {
    for (const part of parts) {
      if (!part.table) {
        years = readYears(part.text) ?? years;
        continue;
      }
      const header = findHeader(part.table);
      if (!header || years.length === 0) continue;
      const rows = part.table.rows.slice(header.end);
      const groupColumn = header.columns.name[0];
      for (const row of rows) {
        // 쪽이 넘어가면 이어지는 학부 칸이 비어 있음. 표 중간의 빈칸은 학부가 없는 학과라서 이어 쓰지 않음
        const isContinued = row[groupColumn] === rows[0][groupColumn];
        const { group, department } = readRow(row, header.columns, isContinued ? lastGroup : "");
        lastGroup = group;
        if (!department) continue;
        for (const year of years) byYear.set(year, [...(byYear.get(year) ?? []), department]);
      }
    }
  }
  return [...byYear]
    .map(([year, departments]) => ({ year, departments }))
    .sort((a, b) => b.year.localeCompare(a.year));
}

// "마. 2022학년도 입학자" → ["2022"], "2021~2022학년도 입학자" → ["2021", "2022"]
function readYears(text) {
  const match = squeeze(text).match(/(20\d\d)(?:학년도)?(?:[~∼～–-](20\d\d))?학년도입학자/);
  if (!match) return null;
  const from = Number(match[1]);
  const to = Number(match[2] ?? match[1]);
  return Array.from({ length: Math.max(1, to - from + 1) }, (_, i) => String(from + i));
}

function findHeader({ rows, columns }) {
  // 제목이 끝나고 값이 시작되는 줄 = "학과" 칸이 더는 제목이 아닌 첫 줄
  const nameColumn = rows[0].findIndex((cell) => /^학과/.test(squeeze(cell.text)));
  if (nameColumn < 0) return null;
  const end = rows.findIndex((row) => row[nameColumn] !== rows[0][nameColumn]);
  if (end < 0) return null;

  const found = {};
  columns.forEach((_, c) => {
    const titles = [...new Set(rows.slice(0, end).map((row) => row[c]))].map((cell) => squeeze(cell.text));
    const field = FIELDS.find(([, pattern]) => pattern.test(titles.join(">")))?.[0];
    if (field) (found[field] ??= []).push(c);
  });
  return found.total && found.general && found.single ? { end, columns: found } : null;
}

function readRow(row, columns, upperGroup) {
  // 학부 아래에 전공이 나뉜 줄은 칸이 두 개, 아니면 하나로 합쳐져 있음
  const cells = [...new Set(columns.name.map((c) => row[c]))];
  const names = cells.map((cell) => cell.text.replace(/[★☆*]/g, "").trim());
  const group = names.length > 1 ? names[0] || upperGroup : "";
  const name = [group, ...names.slice(names.length > 1 ? 1 : 0)].filter(Boolean).join(" ");

  const read = (field) => readNumber((columns[field] ?? []).map((c) => row[c].text).find(Boolean));
  const single = read("single");
  const general = read("general");
  if (!name || (single === null && general === null)) return { group, department: null };
  return {
    group,
    department: {
      name,
      total: read("total"),
      general,
      // 2017년 이전 입학자처럼 대영역이 없던 때는 모두 0
      geRequired: Object.fromEntries(GE_AREAS.map((area) => [area, read(area) ?? 0])),
      single,
      // 복수전공을 할 때 각 전공의 학점. 사범대학은 "일반복수"가 비어 있고 "교직복수"만 있음
      // "-"(0)는 복수전공을 할 수 없는 학과라 null로 둠
      double: read("double") || read("teacherDouble") || null,
    },
  };
}

// "19이상" → 19, "-" → 0, 빈칸 → null
function readNumber(text = "") {
  const value = squeeze(text);
  if (/^[-–−]$/.test(value)) return 0;
  const match = value.match(/^(\d{1,3})(이상)?$/);
  return match ? Number(match[1]) : null;
}

// 안내서의 표에는 "○○학부 △△전공"만 있어서, 전공을 아직 안 정한 학생이 고를 "○○학부"를 더함.
// 학부의 모든 전공이 학점이 같을 때만 더함
export function addDivisions(departments) {
  const divisions = new Map();
  for (const d of departments) {
    const [division, major] = d.name.split(" ");
    if (major && division.endsWith("학부")) divisions.set(division, [...(divisions.get(division) ?? []), d]);
  }
  const getCredits = (d) => JSON.stringify({ ...d, name: "" });
  const added = [...divisions]
    .filter(([name, majors]) => majors.length > 1 && !departments.some((d) => d.name === name))
    .filter(([, majors]) => majors.every((d) => getCredits(d) === getCredits(majors[0])))
    .map(([name, majors]) => ({ ...majors[0], name }));
  return [...departments, ...added];
}

// 고른 학과로 설정을 바꾼 결과. 표에 없는 값은 지금 설정을 그대로 둠
export function applyRequirement(settings, major, second) {
  const { required } = settings;
  return {
    ...settings,
    majorType: second ? "double" : "single",
    required: {
      ...required,
      총학점: major.total ?? required.총학점,
      교양: major.general ?? required.교양,
      단일전공: major.single ?? required.단일전공,
      주전공: major.double ?? required.주전공,
      복수전공: second?.double ?? required.복수전공,
    },
    geRequired: major.geRequired,
  };
}
