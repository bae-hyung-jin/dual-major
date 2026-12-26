// 설정에서 고른 모든 학과의 교과과정표를 /api/curriculum에서 자동으로 가져와 맞추는 함수
import { getCurriculumPage } from "../data/curriculumPages.js";
import { pickItems, readCurriculumPayload } from "./curriculumImport.js";

// 가져온 페이지의 표들 중 내 전공·입학 연도에 맞는 과목만 꺼냄.
// 어느 전공의 표인지 애매해서 사람이 직접 골라야 하면 items를 null로 돌려줌
export function extractAutoItems(payload, majorName, year, isDouble) {
  const singleSettings = { majorType: "single", guide: { year, major: majorName, second: "" } };
  const parsed = readCurriculumPayload(payload, singleSettings);
  if (parsed.tables.length === 0) return { items: [], needsPick: false };
  const hasAmbiguous = parsed.tables.some((table) => table.problem === "내 전공이면 골라 주세요.");
  if (hasAmbiguous) return { items: null, needsPick: true };
  const matched = parsed.tables.filter((table) => table.problem === "");
  if (matched.length === 0) return { items: [], needsPick: false };
  const items = pickItems(matched, isDouble).map((item) => ({ ...item, major: majorName }));
  return { items, needsPick: false };
}

export async function fetchCurriculumForMajor(majorName, year, fetchImpl = fetch) {
  const pageUrl = getCurriculumPage(majorName);
  if (!pageUrl || !/^\d{4}$/.test(String(year ?? ""))) return { error: "notAllowed" };
  const path = new URL(pageUrl).pathname;
  const query = new URLSearchParams({ path, year: String(year) });
  let response;
  try {
    response = await fetchImpl(`/api/curriculum?${query}`);
  } catch {
    return { error: "network" };
  }
  let data;
  try {
    data = await response.json();
  } catch {
    return { error: "network" };
  }
  if (!response.ok || !Array.isArray(data?.tables)) {
    return { error: data?.error ?? "unknown" };
  }
  return { payload: data };
}
