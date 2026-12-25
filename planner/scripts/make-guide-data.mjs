// 학교 안내서 PDF → src/data/guide.json. 새 학기 안내서가 나오면 한 번만 실행하고 다시 배포하면 됨
// 실행: npm run guide -- 안내서.pdf
import { readFileSync, writeFileSync } from "node:fs";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { packGuide, unpackGuide } from "../src/lib/guideData.js";
import { analyzePages } from "../src/lib/pdf/analyze.js";
import { readPages } from "../src/lib/pdf/readPages.js";

const CMAPS = new URL("../node_modules/pdfjs-dist/cmaps/", import.meta.url);
class KoreanData {
  async fetch({ filename }) {
    return new Uint8Array(readFileSync(new URL(filename, CMAPS)));
  }
}

const data = new Uint8Array(readFileSync(process.argv[2]));
const { pages } = await readPages(pdfjs, { data, BinaryDataFactory: KoreanData, useWorkerFetch: false, verbosity: 0 });
const found = analyzePages(pages);
if (found.kind !== "requirements" || !found.semester) throw new Error("학교 안내서가 아니거나 학기를 못 찾았어요.");

const packed = packGuide(found);
// 줄인 것을 다시 풀었을 때 원래 표와 똑같은지 확인. 학과 순서는 상관없음
const sorted = ({ years, general }) =>
  JSON.stringify([years.map((y) => [y.year, y.departments.map((d) => JSON.stringify(d)).sort()]), general]);
if (sorted(unpackGuide(packed)) !== sorted(found)) throw new Error("줄인 데이터가 원래 표와 달라요.");

// 학과 한 줄에 하나씩 적어서, 학기마다 무엇이 바뀌었는지 git에서 보이게 함
const lines = (list) => `[\n${list.map((item) => `    ${JSON.stringify(item)}`).join(",\n")}\n  ]`;
writeFileSync(
  new URL("../src/data/guide.json", import.meta.url),
  `{\n  "semester": ${JSON.stringify(packed.semester)},\n  "departments": ${lines(packed.departments)},\n  "general": ${lines(packed.general)}\n}\n`,
);
console.log(`${found.semester} 안내서: ${found.years.length}개 연도, 학과 줄 ${found.years.flatMap((y) => y.departments).length}개`);
