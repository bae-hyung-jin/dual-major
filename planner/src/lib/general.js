// 안내서에서 읽은 교양필수 과목 목록 쓰기. 목록 = [{ name, credit, area, field, need: "must" | "choose" }]
import { GE_AREAS } from "../data/constants.js";
import { getGeCredits, isEarned } from "./calc.js";
import { isSameSubject, nameKey } from "./course.js";

// 대영역이 빈 교양필수 과목을 목록에서 찾아 채움. 사용자가 고른 값은 그대로 둠
export function fillGeAreas(courses, list) {
  if (!list) return courses;
  return courses.map((course) => {
    if (course.area !== "교양필수" || course.geArea) return course;
    const found = list.find((item) => isSameSubject(item, course));
    return found ? { ...course, geArea: found.area } : course;
  });
}

// 영역마다 남은 과목: [{ area, need, left(남은 학점), courses }]. 다 채운 영역은 빠짐
export function getGeneralLeft(list, courses, geRequired) {
  const credits = getGeCredits(courses);
  return GE_AREAS.flatMap((area) => {
    const items = list.filter((item) => item.area === area);
    if (items.length === 0) return [];
    const rest = items
      .filter((item) => !courses.some((c) => isEarned(c) && isSameSubject(c, item)))
      .map((item) => ({ ...item, taking: courses.some((c) => c.grade === "" && isSameSubject(c, item)) }));
    const { need } = items[0];
    const left = need === "must" ? rest.reduce((sum, c) => sum + c.credit, 0) : Math.max(0, geRequired[area] - credits[area]);
    return left > 0 && rest.length > 0 ? [{ area, need, left, courses: rest }] : [];
  });
}

// 두 목록에서 달라진 점을 문장으로. 같으면 []
export function compareGeneral(before, after) {
  const find = (list, item) => list.find((other) => nameKey(other.name) === nameKey(item.name));
  const names = (items) => items.map((item) => item.name).join(", ");
  const added = after.filter((item) => !find(before, item));
  const removed = before.filter((item) => !find(after, item));
  const lines = [];
  for (const area of GE_AREAS) {
    const inArea = (items) => items.filter((item) => item.area === area);
    if (inArea(added).length > 0) lines.push(`${area}에 새로 생김: ${names(inArea(added))}`);
    if (inArea(removed).length > 0) lines.push(`${area}에서 빠짐: ${names(inArea(removed))}`);
  }
  for (const item of after) {
    const old = find(before, item);
    if (old && old.area !== item.area) lines.push(`${item.name}: ${old.area}에서 ${item.area}으로 바뀜`);
    if (old && old.credit !== item.credit) lines.push(`${item.name}: ${old.credit}학점에서 ${item.credit}학점으로 바뀜`);
  }
  return lines;
}

// 저장소에서 읽은 목록을 안전한 모양으로 맞춤
export function cleanGeneral(saved) {
  if (!Array.isArray(saved)) return null;
  return saved.flatMap((item) =>
    typeof item?.name === "string" && GE_AREAS.includes(item.area) && Number.isFinite(item.credit)
      ? [{
          name: item.name,
          credit: item.credit,
          area: item.area,
          field: typeof item.field === "string" ? item.field : "",
          need: item.need === "must" ? "must" : "choose",
        }]
      : [],
  );
}
