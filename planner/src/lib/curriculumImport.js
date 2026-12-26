// 북마크나 붙여 넣기로 학과 홈페이지에서 가져온 표를 미리보기에 쓸 모양으로 정리.
import { getCurriculumPage } from "../data/curriculumPages.js";
import { getMajors, makeItem, parseCurriculumText } from "./curriculum.js";

const getSite = (address) => String(address ?? "").match(/^(?:https:\/\/[^/]+)?\/(\w+)\//)?.[1] ?? null;

// 표 제목의 전공 이름. "미디어콘텐츠학부(멀티미디어전공) 교과과정" → "멀티미디어전공". 학부 공통 표는 ""
const getTableMajor = (title) => title.match(/\(([^)]*전공)\)/)?.[1] ?? "";

// 돌려주는 것: { area, tables: [{ title, year, items, skipped, problem }] }
// area = 이 페이지가 설정의 어느 학과인지("주전공"/"복수전공"), 설정에 없는 학과면 null.
// problem = 처음에 빼 둘 까닭. 없으면 ""
export function readCurriculumPayload(payload, settings) {
  const majors = getMajors(settings);
  const site = getSite(payload?.path);
  const sameSite = majors.filter((m) => site && getSite(getCurriculumPage(m.name)) === site);
  const list = Array.isArray(payload?.tables) ? payload.tables : [];
  const names = list.map((t) => getTableMajor(String(t?.title ?? "")));
  // 한 홈페이지를 두 전공이 같이 쓰면 표 제목에 이름이 있는 전공을 고름
  // 붙여 넣은 표는 어느 홈페이지인지 몰라서 표 제목의 전공 이름으로만 찾음
  const candidates = payload?.isPasted ? majors : sameSite;
  const major = candidates.find((m) => names.some((n) => n && m.name.includes(n))) ?? sameSite[0] ?? null;
  const entryYear = settings.guide?.year ?? "";
  // 표 제목에 내 전공이 있는지. 없는데 전공이 여럿이면 무엇이 내 것인지 몰라서 직접 고르게 함
  const hasMine = major !== null && names.some((n) => n && major.name.includes(n));
  const isUnclear = !hasMine && new Set(names.filter(Boolean)).size > 1;

  const tables = list.map((table, index) => {
    const year = /^\d{4}$/.test(table?.year) ? table.year : "";
    const { items, skipped } = parseCurriculumText(String(table?.text ?? ""), false);
    let problem = "";
    if (hasMine && names[index] && !major.name.includes(names[index])) problem = "다른 전공의 표예요.";
    else if (isUnclear && names[index]) problem = "내 전공이면 골라 주세요.";
    else if (year && entryYear && year !== entryYear) problem = `내 입학 연도(${entryYear}년)의 표가 아니에요.`;
    return { title: String(table?.title ?? "") || `표 ${index + 1}`, year, items, skipped, problem };
  });
  return { area: major?.area ?? null, tables: tables.filter((t) => t.items.length > 0) };
}

// 고른 표의 과목들. 복수전공 학과의 표면 전필을 복필로 바꿈
export const pickItems = (tables, isDouble) =>
  tables.flatMap((t) => t.items.map((item) => makeItem(item, isDouble)));
