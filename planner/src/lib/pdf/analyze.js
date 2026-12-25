// 읽은 PDF가 무엇인지 알아내고 알맞게 분석함.
// 결과 kind: "requirements"(졸업 이수학점 표) | "courses"(교과과정표) | "scan"(글자가 없음) | "unknown"
import { findTables } from "./findTables.js";
import { findCourses } from "./findCourses.js";
import { findGeneral } from "./findGeneral.js";
import { findRequirements } from "./findRequirements.js";

// 표지의 "2026학년도 1학기" → "20261". 못 찾으면 null
function findSemester(pages) {
  const cover = pages[0].texts.map((t) => t.text).join("").replace(/\s/g, "");
  const match = cover.match(/(20\d\d)학년도제?([12])학기/);
  return match ? match[1] + match[2] : null;
}

export function analyzePages(pages) {
  if (pages.every((page) => page.texts.length === 0)) return { kind: "scan" };

  const found = pages.map((page) => ({ number: page.number, parts: findTables(page) }));
  const years = findRequirements(found);
  if (years.length > 0) return { kind: "requirements", years, general: findGeneral(found), semester: findSemester(pages) };
  const result = findCourses(found);
  return result.courses.length > 0 ? { kind: "courses", ...result } : { kind: "unknown" };
}
