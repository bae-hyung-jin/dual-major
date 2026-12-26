// Vercel 서버리스 함수(/api/admin).
// 환경변수 ADMIN_ID에 등록된 관리자 학번일 때만 포털 성적, SEMS+ 비교과, 선택 시 교과과정표를 읽어 옴
import { SchoolError, isAdminId, readCourses, readExtra, readGrades } from "../src/lib/adminSchool.js";

const MAX_WRONG = 3;
const WRONG_MS = 10 * 60 * 1000;
const wrongAt = [];
let isBusy = false;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

export async function POST(request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return json(403, { error: "forbidden" });
  }

  const adminEnv = process.env.ADMIN_ID ?? "";
  if (!adminEnv.trim()) {
    return json(503, { error: "notConfigured" });
  }

  let data;
  try {
    const raw = await request.text();
    if (!raw || raw.length > 2000) throw new Error("size");
    data = JSON.parse(raw);
  } catch {
    return json(400, { error: "input" });
  }

  const studentId = typeof data?.id === "string" ? data.id.trim() : "";
  const password = typeof data?.password === "string" ? data.password : "";
  if (!studentId || !password || studentId.length > 100 || password.length > 100) {
    return json(400, { error: "input" });
  }

  // 관리자로 등록된 학번이 아니면 학교 서버에는 아무 요청도 보내지 않고 바로 거절
  if (!isAdminId(studentId, adminEnv)) {
    return json(403, { error: "notAdmin" });
  }

  const now = Date.now();
  while (wrongAt.length > 0 && now - wrongAt[0] >= WRONG_MS) wrongAt.shift();
  if (wrongAt.length >= MAX_WRONG) {
    return json(429, { error: "wait" });
  }
  if (isBusy) {
    return json(409, { error: "busy" });
  }

  isBusy = true;
  try {
    const grades = await readGrades(studentId, password);
    const result = { grades };

    try {
      result.extra = await readExtra(studentId, password);
    } catch (error) {
      if (error instanceof SchoolError) {
        if (error.code === "semsLogin") wrongAt.push(Date.now());
        result.extraError = { error: error.code, step: error.step, status: error.status };
      } else {
        console.error("admin extra failed");
        result.extraError = { error: "unknown" };
      }
    }

    if (typeof data.curriculumPath === "string" && data.curriculumPath && typeof data.curriculumYear === "string") {
      try {
        result.curriculum = await readCourses(data.curriculumPath, data.curriculumYear);
      } catch (error) {
        if (error instanceof SchoolError) {
          result.curriculumError = { error: error.code, step: error.step, status: error.status };
        } else {
          console.error("admin curriculum failed");
          result.curriculumError = { error: "unknown" };
        }
      }
    }

    return json(200, result);
  } catch (error) {
    if (error instanceof SchoolError) {
      if (error.code === "login") wrongAt.push(Date.now());
      console.error("admin grades error:", error.code);
      return json(502, { error: error.code, step: error.step, status: error.status });
    }
    console.error("admin grades unexpected error");
    return json(500, { error: "unknown" });
  } finally {
    isBusy = false;
  }
}
