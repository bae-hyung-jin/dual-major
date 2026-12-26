// 브라우저 저장소(localStorage)와 백업 파일 읽기·쓰기. 서버로는 아무것도 안 보냄.
import { DEFAULT_SETTINGS } from "../data/constants.js";
import { makeCourse } from "./course.js";
import { MULTIMEDIA_CURRICULUM, MULTIMEDIA_MAJOR } from "../data/presets.js";
import { makeItem } from "./curriculum.js";
import { normalizeExtra } from "./extra.js";
import { cleanGuide } from "./guide.js";
import { normalizeSim } from "./simulate.js";
import { normalizeView } from "./view.js";

// 원본 앱은 "courses"를 씀. 같은 주소(localhost:5173)에서 켜도 원본 데이터를
// 건드리지 않도록 앞에 이름을 붙여서 따로 저장함
const PREFIX = "seowon-credit:";
const ORIGINAL_KEY = "courses";

// 저장소가 막혔거나 내용이 깨져 있어도 앱이 하얗게 죽지 않게 null로 돌려줌
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// 시크릿 모드 등에서 저장이 되는지 미리 확인
export function canSave() {
  const ok = write(`${PREFIX}test`, 1);
  if (ok) localStorage.removeItem(`${PREFIX}test`);
  return ok;
}

// ---------- 읽은 값을 안전한 모양으로 맞추기 (저장소와 백업 파일이 같이 씀) ----------

const cleanList = (saved, make) => (Array.isArray(saved) ? saved.map((raw) => make(raw)).filter(Boolean) : []);

// 저장된 값 중 0 이상인 숫자만 쓰고, 나머지는 기본값으로 채움
const mergeNumbers = (defaults, saved) =>
  Object.fromEntries(
    Object.entries(defaults).map(([name, value]) => [
      name,
      Number.isFinite(saved?.[name]) && saved[name] >= 0 ? saved[name] : value,
    ]),
  );

const cleanSettings = (saved) => ({
  majorType: saved?.majorType === "single" ? "single" : DEFAULT_SETTINGS.majorType,
  required: mergeNumbers(DEFAULT_SETTINGS.required, saved?.required),
  geRequired: mergeNumbers(DEFAULT_SETTINGS.geRequired, saved?.geRequired),
  guide: cleanGuide(saved?.guide),
});

// 학과를 적어 두지 않던 때 저장한 과목. 예시로 넣은 것이면 멀티미디어전공이라고 적어 줌
const EXAMPLE_CODES = new Set(MULTIMEDIA_CURRICULUM.map((c) => c.code));
const makeSavedItem = (raw) =>
  makeItem(raw && raw.major === undefined && EXAMPLE_CODES.has(raw.code) ? { ...raw, major: MULTIMEDIA_MAJOR } : raw);

// 앱이 저장하는 여섯 가지와 각각을 맞추는 함수
const CLEANERS = {
  courses: (saved) => cleanList(saved, makeCourse),
  settings: cleanSettings,
  sim: normalizeSim,
  curriculum: (saved) => cleanList(saved, makeSavedItem),
  extra: normalizeExtra,
  view: normalizeView,
};

// 아무것도 안 넣은 처음 상태
export const getEmptyData = () =>
  Object.fromEntries(Object.entries(CLEANERS).map(([name, clean]) => [name, clean(null)]));

export function load(name) {
  let saved = read(PREFIX + name);
  // 이 앱의 과목이 없으면(처음 켬) 원본 앱의 과목을 읽어서 복사해 옴
  if (name === "courses" && saved === null) saved = read(ORIGINAL_KEY);
  return CLEANERS[name](saved);
}

// 다른 탭이 저장하면 새 값을 알려 줌. storage 이벤트는 저장한 탭 말고 다른 탭에서만 일어남
export function onOtherTabSave(name, onChange) {
  const handle = (event) => {
    if (event.key === PREFIX + name && event.newValue !== null) onChange(load(name));
  };
  window.addEventListener("storage", handle);
  return () => window.removeEventListener("storage", handle);
}

export const save = (name, value) => write(PREFIX + name, value);

// ---------- 백업 파일 ----------

const APP_NAME = "seowon-credit";

export const makeBackup = (data) =>
  JSON.stringify({ app: APP_NAME, version: 1, savedAt: new Date().toISOString(), ...data }, null, 2);

// 백업 파일 내용을 읽음. 이 앱의 파일이 아니면 null
export function parseBackup(text) {
  try {
    const data = JSON.parse(text);
    if (data?.app !== APP_NAME || !Array.isArray(data.courses)) return null;
    return Object.fromEntries(Object.entries(CLEANERS).map(([name, clean]) => [name, clean(data[name])]));
  } catch {
    return null;
  }
}
