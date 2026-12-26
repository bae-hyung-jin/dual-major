// 전 학과 교과과정표 자동 조회 API(GET /api/curriculum?path=/학과/번호/subview.do&year=2022).
// - 개인정보·로그인이 전혀 없는 공개 학과 교과과정표만 읽음
// - 등록된 43개 서원대학교 학과 페이지 경로만 허용하고, Vercel CDN에 7일 동안 캐시해서 학교 서버 부담을 줄임
import { isAllowedCurriculumPath } from "../src/data/curriculumPages.js";
import { SchoolError, readCourses } from "../src/lib/adminSchool.js";

const CACHE_OK = "public, max-age=3600, s-maxage=604800, stale-while-revalidate=2592000";

const json = (status, body, cacheControl = "no-store") =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const path = (searchParams.get("path") ?? "").trim();
  const year = (searchParams.get("year") ?? "").trim();

  if (!isAllowedCurriculumPath(path) || !/^20(1\d|2[0-9])$/.test(year)) {
    return json(400, { error: "notAllowed" });
  }

  try {
    const result = await readCourses(path, year);
    return json(200, result, CACHE_OK);
  } catch (error) {
    if (error instanceof SchoolError) {
      console.error("curriculum fetch error:", error.code, path, year);
      const status = error.code === "noTable" ? 404 : 502;
      return json(status, { error: error.code, step: error.step, status: error.status });
    }
    console.error("curriculum unexpected error");
    return json(500, { error: "unknown" });
  }
}
