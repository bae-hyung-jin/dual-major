// 새 학기 안내서가 학교 사이트에 나왔는지 보고, 나왔으면 guide.json을 새로 만들고 무엇이 바뀌었는지 정리함
// 깃허브 Actions(.github/workflows/guide.yml)가 실행함. 직접 해 보기: SEMESTER=20271 npm run check-guide
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { getGuideUrl } from "../src/lib/guide.js";
import { unpackGuide } from "../src/lib/guideData.js";

const GUIDE = new URL("../src/data/guide.json", import.meta.url);
const readGuide = () => unpackGuide(JSON.parse(readFileSync(GUIDE, "utf8")));

// 강의계획서를 넣는 1월과 7월부터 나올 수 있어서, 1~6월에는 1학기, 7~12월에는 2학기 것을 찾음
function getSemesterToFind(now = new Date()) {
  return `${now.getFullYear()}${now.getMonth() < 6 ? 1 : 2}`;
}

// Actions의 다음 단계에 값을 넘김
function finish(message, semester = "") {
  console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${message}\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `semester=${semester}\n`);
}

// 학교에 아직 파일이 없으면 null. 접속이 막히거나 서버가 고장 났으면 오류를 내서 실패로 보이게 함
async function download(semester) {
  const response = await fetch(getGuideUrl(semester), { signal: AbortSignal.timeout(120_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`학교 사이트가 ${response.status}로 답했어요.`);
  const file = Buffer.from(await response.arrayBuffer());
  return file.subarray(0, 5).toString() === "%PDF-" ? file : null;
}

const COLUMNS = { total: "졸업", general: "교양", single: "단수전공", double: "복수전공" };
const describe = (d) =>
  [...Object.entries(COLUMNS).map(([key, label]) => [label, d[key]]), ...Object.entries(d.geRequired)];

function compare(before, after) {
  const lines = [];
  for (const { year, departments } of after.years) {
    const old = before.years.find((y) => y.year === year);
    if (!old) {
      lines.push(`- **${year}년 입학자가 새로 생김:** 학과 ${departments.length}개`);
      continue;
    }
    for (const d of departments) {
      const last = old.departments.find((o) => o.name === d.name);
      if (!last) {
        lines.push(`- ${year}년 ${d.name}: 새로 생김`);
        continue;
      }
      const lastValues = describe(last);
      const changes = describe(d).flatMap(([label, value], i) =>
        value === lastValues[i][1] ? [] : [`${label} ${lastValues[i][1] ?? "없음"} → ${value ?? "없음"}`]);
      if (changes.length > 0) lines.push(`- ${year}년 ${d.name}: ${changes.join(", ")}`);
    }
    for (const o of old.departments) {
      if (!departments.some((d) => d.name === o.name)) lines.push(`- ${year}년 ${o.name}: 없어짐`);
    }
  }
  for (const { year } of before.years) {
    if (!after.years.some((y) => y.year === year)) lines.push(`- **${year}년 입학자가 없어짐**`);
  }
  if (JSON.stringify(before.general) !== JSON.stringify(after.general)) lines.push("- 교양필수 과목표가 바뀜");
  return lines.length > 0 ? lines : ["- 학점과 교양필수 과목은 그대로예요. 학기 표시만 바뀌어요."];
}

const semester = process.env.SEMESTER || getSemesterToFind();
if (!/^20\d\d[12]$/.test(semester)) throw new Error("학기는 20271처럼 적어 주세요.");

const before = readGuide();
const file = semester > before.semester ? await download(semester) : null;
if (semester <= before.semester) finish(`${semester} 안내서는 이미 앱에 들어 있어요.`);
else if (!file) finish(`${semester} 안내서가 아직 없어요.`);
else {
  writeFileSync("guide.pdf", file);
  execFileSync(process.execPath, ["scripts/make-guide-data.mjs", "guide.pdf"], { stdio: "inherit" });
  const after = readGuide();
  if (after.semester !== semester) throw new Error(`${semester} 주소에 ${after.semester} 안내서가 있어요.`);
  const report = [
    `학교의 ${semester} 안내서로 \`src/data/guide.json\`을 새로 만들었어요.`,
    "", `안내서: ${getGuideUrl(semester)}`,
    "", "## 바뀐 점", ...compare(before, after), "",
  ].join("\n");
  writeFileSync("changes.md", report);
  finish(report, semester);
}
