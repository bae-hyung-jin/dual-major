// 앱에 들어 있는 교과과정표를 버튼을 누르지 않아도 바로 보여 주기
import { findCurriculum } from "../data/presets.js";
import { makeItem, splitByMajor } from "./curriculum.js";

const getSections = (items, settings) => splitByMajor(items, settings).sections;

// 과목이 하나도 없는 내 학과에 앱의 표가 있으면 그 표를 붙임. emptied = 사람이 일부러 비운 학과라서 채우지 않을 이름들.
// 저장은 하지 않고 볼 때마다 붙여서, 학과나 입학 연도를 바꾸면 표도 따라 바뀜. 고치거나 지우면 그때 저장됨
export const addReadyItems = (items, settings, emptied) =>
  getSections(items, settings).reduce((all, { area, name, items: own }) => {
    const ready = own.length === 0 && !emptied.includes(name) ? findCurriculum(name, settings.guide.year) : null;
    return ready ? [...all, ...ready.items.map((raw) => ({ ...makeItem(raw, area === "복수전공"), major: name }))] : all;
  }, items);

// 과목이 있다가 방금 모두 지워진 학과들
export const findEmptied = (before, after, settings) => {
  const left = getSections(after, settings);
  return getSections(before, settings)
    .filter(({ items }, i) => items.length > 0 && left[i].items.length === 0)
    .map(({ name }) => name);
};
