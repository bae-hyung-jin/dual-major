// 화면에서 관리자 가져오기(/api/admin)를 부르고 안내 문구를 만드는 함수
import { getCurriculumPage } from "../data/curriculumPages.js";
import { getMajors } from "./curriculum.js";

const ADMIN_ERRORS = {
  notAdmin: "관리자로 등록된 학번만 사용할 수 있어요. 일반 학생은 북마크나 붙여 넣기를 이용해 주세요.",
  notConfigured: "아직 Vercel 환경변수에 관리자 학번(ADMIN_ID)이 등록되지 않았어요.",
  forbidden: "이 화면에서 보낸 요청만 처리할 수 있어요.",
  login: "학교가 로그인을 받아 주지 않았어요. 학번과 비밀번호를 확인해 주세요. 계정이 잠길 수 있으니 여러 번 누르지는 말아 주세요.",
  semsLogin: "SEMS+가 로그인을 받아 주지 않았어요.",
  unreachable: "학교 사이트에 연결하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
  tls: "학교 사이트의 보안 인증서를 확인하지 못해서 비밀번호를 보내지 않고 멈췄어요.",
  busy: "이미 가져오는 중이에요. 잠시만 기다려 주세요.",
  wait: "세 번 틀려서 10분 동안 쉬어요. 학교 계정이 잠기지 않게 막아 둔 거예요.",
  blocked: "학교 사이트가 서버 연결을 막았어요.",
  server: "학교 사이트에 일시적인 문제가 있어요. 잠시 뒤에 다시 해 주세요.",
  elsewhere: "로그인한 뒤에 예상과 다른 화면이 나왔어요.",
  refused: "로그인은 됐는데 성적을 내주지 않았어요.",
  changed: "학교 화면의 모양이 바뀌어서 읽지 못했어요.",
  empty: "포털에 확정된 성적이 아직 없어요.",
  noTable: "그 연도의 교과과정표를 찾지 못했어요.",
  notAllowed: "허용된 서원대학교 교과과정표 주소가 아니에요.",
  input: "학번과 비밀번호를 넣어 주세요.",
  network: "서버에 연결하지 못했어요. 배포된 사이트인지 확인해 주세요.",
};

export function describeAdminError({ error, step, status } = {}) {
  const base = ADMIN_ERRORS[error] ?? "가져오지 못했어요. 새로고침하고 다시 시도해 주세요.";
  const where = step ? ` (막힌 곳: ${step}${status ? `, ${status}` : ""})` : "";
  return base + where;
}

// 설정된 전공 중 학교 홈페이지 교과과정표 주소가 있는 전공 목록: [{ label, path, year }]
export function getAdminCurriculumTargets(settings) {
  const year = settings?.guide?.year ?? "";
  if (!/^\d{4}$/.test(year)) return [];
  const seen = new Set();
  const targets = [];
  for (const major of getMajors(settings)) {
    if (!major.name) continue;
    const url = getCurriculumPage(major.name);
    if (!url) continue;
    const path = new URL(url).pathname;
    if (seen.has(path)) continue;
    seen.add(path);
    targets.push({ label: `${major.name} (${year}년)`, path, year });
  }
  return targets;
}

export async function requestAdminImport(payload) {
  let response;
  try {
    response = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return { error: "network" };
  }
  try {
    return await response.json();
  } catch {
    return { error: "network" };
  }
}
