// 관리자 전용 학교 데이터 가져오기(포털 성적, SEMS+ 비교과, 학과 교과과정표).
// - 환경변수 ADMIN_ID에 등록된 관리자 학번과 일치할 때만 학교 서버에 연결함
// - 학번, 비밀번호, 학교 쿠키는 어디에도 저장하거나 기록하지 않음
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import https from "node:https";
import { findExtraItems } from "./extra.js";

const PORTAL_HOST = "info.seowon.ac.kr";
const PORTAL_API = "/sch/sgra/SgradcCtr/";
const PORTAL_OPEN_GRADES = "/com/SsoCtr/ssoLogin.do?sysCd=vue";
const PORTAL_MENU = "?menuId=M106021&pgmId=P004511";
const GRADE_COLUMNS = ["subjtCd", "subjtNm", "cmpsjCdt", "cmpsjGradeGrdCd", "cmpsjDivCd"];

const SEMS_HOST = "semsplus.seowon.ac.kr";
const SEMS_LOGIN = "/common/login/";
const SEMS_EXTRA = "/client/certi/myCertiSta/myNcrCerti/mainView.do";
const SEMS_EXTRA_MENU = "CLT700020020";

const COURSE_HOST = "www.seowon.ac.kr";
const SUBVIEW_PATH = /^\/[\w-]+\/\d+\/subview\.do$/;
const ACTION_PATH = /^\/sbj\/[\w-]+\/\d+\/list\.do$/;

const ALLOWED_HOSTS = new Set([PORTAL_HOST, SEMS_HOST, COURSE_HOST]);

export class SchoolError extends Error {
  constructor(code, step = "", status = 0) {
    super(code);
    this.code = code;
    this.step = step;
    this.status = status;
  }
}

const sha256 = (text) => createHash("sha256").update(String(text), "utf8").digest();

// 환경변수 ADMIN_ID(쉼표로 여러 개 가능)와 입력한 학번을 길이 노출 없이 비교
export function isAdminId(studentId, adminEnv = "") {
  const given = String(studentId ?? "").trim();
  if (!given) return false;
  const list = String(adminEnv ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (list.length === 0) return false;
  const target = sha256(given);
  let matched = false;
  for (const allowed of list) {
    if (timingSafeEqual(target, sha256(allowed))) matched = true;
  }
  return matched;
}

// HTML 엔티티(&amp; 등) 풀기
export function decodeHtml(text) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return String(text ?? "").replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, code) => {
    if (code[0] === "#") {
      const num = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(num) ? String.fromCodePoint(num) : full;
    }
    return named[code] ?? full;
  });
}

function readAttrs(tag) {
  const attrs = {};
  const pattern = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const body = tag.replace(/^<\w+\s*|\s*\/?>$/g, "");
  for (const match of body.matchAll(pattern)) {
    const name = match[1].toLowerCase();
    const raw = match[2] ?? match[3] ?? match[4] ?? "";
    attrs[name] = decodeHtml(raw);
    if (match[2] === undefined && match[3] === undefined && match[4] === undefined) {
      attrs[`has:${name}`] = true;
    }
  }
  return attrs;
}

const stripTags = (html) =>
  decodeHtml(
    String(html ?? "")
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();

// 학교 서버 세 곳(포털, SEMS+, 학과 홈페이지)으로만 HTTPS 요청을 보냄
export function httpsSend(host, method, path, body = null, headers = {}) {
  if (!ALLOWED_HOSTS.has(host)) return Promise.reject(new SchoolError("notAllowed", "주소 확인"));
  return new Promise((resolve, reject) => {
    const payload = body === null ? null : Buffer.from(body, "utf8");
    const req = https.request(
      {
        hostname: host,
        port: 443,
        method,
        path,
        timeout: 12_000,
        headers: {
          "User-Agent": "seowon-credit-my/1",
          ...(payload ? { "Content-Length": String(payload.length) } : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        let total = 0;
        res.on("data", (chunk) => {
          total += chunk.length;
          if (total <= 5_000_000) chunks.push(chunk);
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 0,
            location: res.headers.location ?? null,
            setCookies: res.headers["set-cookie"] ?? [],
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (err) => {
      const isTls = /CERT|SSL|TLS|UNABLE_TO_VERIFY/i.test(String(err?.code ?? "") + String(err?.message ?? ""));
      reject(new SchoolError(isTls ? "tls" : "unreachable"));
    });
    if (payload) req.write(payload);
    req.end();
  });
}

class Client {
  constructor(host, send = httpsSend) {
    this.host = host;
    this.rawSend = send;
    this.cookies = new Map();
    this.step = "";
  }

  fail(code, status = 0) {
    return new SchoolError(code, this.step, status);
  }

  async send(method, path, body = null, headers = {}) {
    const cookieHeader =
      this.cookies.size > 0
        ? { Cookie: [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ") }
        : {};
    let response;
    try {
      response = await this.rawSend(this.host, method, path, body, { ...cookieHeader, ...headers });
    } catch (error) {
      if (error instanceof SchoolError) throw new SchoolError(error.code, error.step || this.step, error.status);
      throw this.fail("unreachable");
    }
    for (const line of response.setCookies ?? []) {
      const found = String(line).match(/^\s*([^=;\s]+)=([^;]*)/);
      if (found) this.cookies.set(found[1], found[2]);
    }
    if (response.status === 403 || response.status === 429) throw this.fail("blocked", response.status);
    if (response.status >= 500) throw this.fail("server", response.status);
    return response;
  }

  async follow(status, location, startPath) {
    let currentPath = startPath;
    let currentStatus = status;
    let currentLocation = location;
    for (let i = 0; i < 5; i += 1) {
      if (!(currentStatus >= 300 && currentStatus < 400 && currentLocation)) break;
      const next = new URL(currentLocation, `https://${this.host}${currentPath}`);
      if (next.protocol !== "https:" || next.host !== this.host) break;
      currentPath = next.pathname + next.search;
      ({ status: currentStatus, location: currentLocation } = await this.send("GET", currentPath));
    }
    return { path: currentPath.split("?")[0], status: currentStatus };
  }
}

// ---------- 1. 통합정보시스템(포털) 성적 ----------

export async function readGrades(studentId, password, send = httpsSend) {
  const portal = new Client(PORTAL_HOST, send);
  portal.step = "로그인 화면";
  await portal.send("GET", "/por/ln");

  portal.step = "로그인";
  const form = new URLSearchParams({ uid: studentId, password }).toString();
  const first = await portal.send("POST", "/por/lgin", form, {
    "Content-Type": "application/x-www-form-urlencoded",
    Origin: `https://${PORTAL_HOST}`,
    Referer: `https://${PORTAL_HOST}/por/ln`,
  });
  const after = await portal.follow(first.status, first.location, "/por/lgin");
  if ((after.path === "/por/ln" || after.path === "/por/lgin") && after.status < 300) {
    throw portal.fail("login", after.status);
  }
  const otherPage = after.path === "/por/mn" ? null : portal.fail("elsewhere", after.status);

  portal.step = "성적 시스템으로 넘어가기";
  await portal.send("GET", PORTAL_OPEN_GRADES, null, { Referer: `https://${PORTAL_HOST}/por/mn` });

  const askPortal = async (name, syy, smtCd) => {
    const body = JSON.stringify({ dsParam: { syy, smtCd } });
    const { status, text } = await portal.send("POST", PORTAL_API + name + PORTAL_MENU, body, {
      "Content-Type": "application/json",
      Accept: "application/json, text/plain, */*",
      Origin: `https://${PORTAL_HOST}`,
      Referer: `https://${PORTAL_HOST}/vue/M106021`,
    });
    if (status !== 200) return { data: null, status };
    try {
      const parsed = JSON.parse(text);
      return { data: parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null, status };
    } catch {
      return { data: null, status };
    }
  };

  portal.step = "학기 목록";
  let { data: totals, status } = await askPortal("findGradeTotalDtlsStuList.do", "", "");
  if (!totals) {
    portal.step = "성적 시스템 로그인 확인";
    await portal.send("POST", "/com/SsoCtr/sso_login.do", "{}", {
      "Content-Type": "application/json",
      Origin: `https://${PORTAL_HOST}`,
      Referer: `https://${PORTAL_HOST}/vue/`,
    });
    portal.step = "학기 목록";
    ({ data: totals, status } = await askPortal("findGradeTotalDtlsStuList.do", "", ""));
  }
  if (!totals) throw otherPage ?? portal.fail("refused", status);
  if (!Array.isArray(totals.dsSgra251)) throw portal.fail("changed", status);

  const semesters = totals.dsSgra251.filter((s) => s?.syy && s?.smtCd);
  if (semesters.length === 0) throw portal.fail("empty");

  portal.step = "학기별 성적";
  const rows = [];
  const failed = [];
  let credits = 0;
  for (const semester of semesters) {
    const { syy, smtCd } = semester;
    const { data } = await askPortal("findGradeMastrDtlsStuList.do", syy, smtCd);
    if (!Array.isArray(data?.dsSgra211)) {
      failed.push(`${syy}년 ${smtCd}`);
      continue;
    }
    for (const row of data.dsSgra211) {
      const picked = { syy, smtCd };
      for (const col of GRADE_COLUMNS) picked[col] = row?.[col] ?? null;
      rows.push(picked);
    }
    const acquired = Number(semester.acqsCdt);
    credits = Number.isFinite(acquired) ? credits + acquired : Number.NaN;
  }
  if (rows.length === 0) throw portal.fail("changed");

  return {
    app: "seowon-credit-import",
    version: 1,
    dsSgra211: rows,
    failed,
    schoolCredits: Number.isFinite(credits) ? credits : null,
  };
}

// ---------- 2. SEMS+ 비교과와 CUKI 마일리지 ----------

function modPow(base, exponent, modulus) {
  let result = 1n;
  let b = base % modulus;
  let e = exponent;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % modulus;
    e >>= 1n;
    b = (b * b) % modulus;
  }
  return result;
}

// SEMS+ 로그인 화면의 rsa.js와 같은 RSA PKCS#1 v1.5 암호화
export function lockRsa(text, modulusHex, exponentHex) {
  const n = BigInt(`0x${modulusHex}`);
  const e = BigInt(`0x${exponentHex}`);
  const size = Math.floor((n.toString(2).length + 7) / 8);
  const data = Buffer.from(text, "utf8");
  if (data.length > size - 11) throw new RangeError("RSA input too long");
  const padLen = size - data.length - 3;
  const block = Buffer.alloc(size);
  block[0] = 0x00;
  block[1] = 0x02;
  for (let i = 0; i < padLen; i += 1) block[2 + i] = randomInt(1, 256);
  block[2 + padLen] = 0x00;
  data.copy(block, 3 + padLen);
  const locked = modPow(BigInt(`0x${block.toString("hex")}`), e, n);
  return locked.toString(16).padStart(size * 2, "0");
}

function parseSubmitForm(html) {
  const fields = {};
  for (const formMatch of String(html ?? "").matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
    if (readAttrs(`<form ${formMatch[1]}>`).id !== "submitForm") continue;
    for (const inputMatch of formMatch[2].matchAll(/<input\b[^>]*>/gi)) {
      const attrs = readAttrs(inputMatch[0]);
      if (!attrs.name) continue;
      const kind = (attrs.type || "text").toLowerCase();
      if (["submit", "button", "image", "reset", "file"].includes(kind)) continue;
      if ((kind === "checkbox" || kind === "radio") && !("checked" in attrs)) continue;
      fields[attrs.name] = attrs.value ?? "";
    }
  }
  return fields;
}

export async function readExtra(studentId, password, send = httpsSend) {
  const sems = new Client(SEMS_HOST, send);
  const postSems = (path, fields, isScript = false) =>
    sems.send("POST", path, new URLSearchParams(fields).toString(), {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      Origin: `https://${SEMS_HOST}`,
      Referer: `https://${SEMS_HOST}${SEMS_LOGIN}loginView.do`,
      ...(isScript ? { "X-Requested-With": "XMLHttpRequest", Accept: "application/json, */*" } : {}),
    });

  const askSemsJson = async (path, fields) => {
    const { status, text } = await postSems(path, fields, true);
    try {
      const data = JSON.parse(text);
      if (status === 200 && data && typeof data === "object" && !Array.isArray(data)) return data;
    } catch {
      // 아래에서 changed 오류로 처리
    }
    throw sems.fail("changed", status);
  };

  sems.step = "SEMS+ 로그인 화면";
  const loginPage = await sems.send("GET", `${SEMS_LOGIN}loginView.do`);
  const fields = parseSubmitForm(loginPage.text);
  if (!("usrId" in fields) || !("token" in fields)) throw sems.fail("changed", loginPage.status);
  fields.lang = "";

  const key = await askSemsJson(`${SEMS_LOGIN}rsaData.do`, {});
  try {
    fields.usrId = lockRsa(studentId, key.RSAModulus, key.RSAExponent);
    fields.token = lockRsa(password, key.RSAModulus, key.RSAExponent);
  } catch {
    throw sems.fail("changed", loginPage.status);
  }

  sems.step = "SEMS+ 로그인";
  const answer = await askSemsJson(`${SEMS_LOGIN}loginSeowon.do`, fields);
  if (answer.success !== true) throw sems.fail("semsLogin", 200);

  sems.step = "SEMS+ 첫 화면";
  const forward = new URL(String(answer.forwardUrl || ""), `https://${SEMS_HOST}/`);
  if (forward.protocol === "https:" && forward.host === SEMS_HOST && forward.pathname !== "/") {
    const moved = await postSems(forward.pathname, { menu: String(answer.menu || "") });
    await sems.follow(moved.status, moved.location, forward.pathname);
  }

  sems.step = "비교과 졸업인증 화면";
  const extraPage = await postSems(SEMS_EXTRA, { menu: SEMS_EXTRA_MENU });
  const items = findExtraItems(stripTags(extraPage.text));
  if (items.length === 0) throw sems.fail("changed", extraPage.status);
  return { app: "seowon-credit-extra", version: 1, items };
}

// ---------- 3. 학과 홈페이지 교과과정표 ----------

export function tidyCourseText(text) {
  const romanFixed = String(text ?? "").replace(/(?<=[가-힣])(Ｉ+)(?=$|\s)/g, (_, m) => "Ⅰ".repeat(m.length));
  const half = [...romanFixed]
    .map((c) => (c >= "！" && c <= "～" ? String.fromCodePoint(c.codePointAt(0) - 0xfee0) : c))
    .join("");
  return half.replaceAll("ⅠⅠⅠ", "Ⅲ").replaceAll("ⅠⅠ", "Ⅱ");
}

export function parseCourseForms(html) {
  const forms = [];
  for (const formMatch of String(html ?? "").matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
    const formAttrs = readAttrs(`<form ${formMatch[1]}>`);
    const body = formMatch[2];
    const fields = {};
    for (const inputMatch of body.matchAll(/<input\b[^>]*>/gi)) {
      const attrs = readAttrs(inputMatch[0]);
      if ((attrs.type || "").toLowerCase() === "hidden" && attrs.name) fields[attrs.name] = attrs.value ?? "";
    }
    let title = "";
    for (const labelMatch of body.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/gi)) {
      if (readAttrs(`<label ${labelMatch[1]}>`).for === "findYear") {
        const cleaned = stripTags(labelMatch[2]).replace(/\s*검색할.*$/, "").trim();
        if (cleaned) title = cleaned;
      }
    }
    const years = [];
    let year = "";
    for (const selectMatch of body.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/gi)) {
      const selectAttrs = readAttrs(`<select ${selectMatch[1]}>`);
      if (selectAttrs.name !== "findYear") continue;
      if (!title && selectAttrs.title) title = selectAttrs.title.replace(/\s*검색할.*$/, "").trim();
      for (const optMatch of selectMatch[2].matchAll(/<option\b([^>]*)>/gi)) {
        const optAttrs = readAttrs(optMatch[0]);
        if (!optAttrs.value) continue;
        years.push(optAttrs.value);
        if ("selected" in optAttrs || optAttrs["has:selected"]) year = optAttrs.value;
      }
    }
    const rows = [];
    for (const rowMatch of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...rowMatch[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) => stripTags(m[1]));
      if (cells.length > 0) rows.push(cells);
    }
    forms.push({ action: formAttrs.action || "", fields, years, year, title, rows });
  }
  return forms;
}

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export async function readCourses(path, year, send = httpsSend, pause = 1000) {
  if (!SUBVIEW_PATH.test(path) || !/^20\d\d$/.test(String(year))) {
    throw new SchoolError("notAllowed", "주소 확인");
  }
  const school = new Client(COURSE_HOST, send);

  const askForms = async (step, method, reqPath, fields = null, referer = "") => {
    school.step = step;
    const headers = {
      ...(referer ? { Referer: `https://${COURSE_HOST}${referer}` } : {}),
      ...(fields
        ? {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            Origin: `https://${COURSE_HOST}`,
          }
        : {}),
    };
    let current = reqPath;
    let res = await school.send(method, current, fields ? new URLSearchParams(fields).toString() : null, headers);
    for (let i = 0; i < 3; i += 1) {
      if (!([301, 302, 303, 307, 308].includes(res.status) && res.location)) break;
      const target = new URL(res.location, `https://${COURSE_HOST}${current}`);
      if (
        target.protocol !== "https:" ||
        target.host !== COURSE_HOST ||
        (!SUBVIEW_PATH.test(target.pathname) && !ACTION_PATH.test(target.pathname))
      ) {
        throw school.fail("elsewhere", res.status);
      }
      current = target.pathname + target.search;
      res = await school.send("GET", current, null, referer ? { Referer: `https://${COURSE_HOST}${referer}` } : {});
    }
    if (res.status !== 200) throw school.fail("changed", res.status);
    return parseCourseForms(res.text);
  };

  const forms = (await askForms("교과과정표 페이지", "GET", path)).filter((f) => f.years.length > 0);
  if (forms.length === 0) throw new SchoolError("changed", "교과과정표 페이지", 200);

  const tables = [];
  for (const initial of forms) {
    const step = `${initial.title || "교과과정표"} ${year}년 검색`;
    if (!initial.years.includes(year)) continue;
    let form = initial;
    if (form.year !== year) {
      const target = new URL(form.action, `https://${COURSE_HOST}${path}`);
      if (target.protocol !== "https:" || target.host !== COURSE_HOST || !ACTION_PATH.test(target.pathname)) {
        throw new SchoolError("elsewhere", step);
      }
      if (pause > 0) await sleep(pause);
      const found = await askForms(step, "POST", target.pathname, { ...form.fields, findYear: year }, path);
      form = found.find((f) => new URL(f.action, `https://${COURSE_HOST}${path}`).pathname === target.pathname) ?? null;
      if (!form) throw new SchoolError("changed", step, 200);
    }
    const rows = form.rows.filter((r) => r.length > 1).map((r) => r.map(tidyCourseText));
    if (rows.length > 1) {
      if (form.year !== year) throw new SchoolError("changed", step, 200);
      tables.push({
        title: form.title,
        year,
        text: rows.map((r) => r.join("\t")).join("\n"),
      });
    }
  }
  if (tables.length === 0) throw new SchoolError("noTable", `${year}년 표`);
  return { path, tables };
}
