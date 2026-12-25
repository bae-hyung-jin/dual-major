// PDF 파일 열기. pdf.js는 커서 이 파일은 PDF를 고른 순간에만 import()로 불러옴 → 첫 화면은 그대로 빠름
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.min.mjs";
// ?url = 파일 내용 대신 주소를 가져옴 (Vite 기능). worker는 PDF를 푸는 일을 화면과 따로 해 주는 일꾼 파일
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { readPages } from "./readPages.js";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

// 한글 글자표(cmap). 글꼴이 안 들어 있는 한글 PDF를 읽을 때만 필요해서, 그때 필요한 것만 내려받음
const cmaps = import.meta.glob(
  [
    "/node_modules/pdfjs-dist/cmaps/Adobe-Korea1-*.bcmap",
    "/node_modules/pdfjs-dist/cmaps/KSC*.bcmap",
    "/node_modules/pdfjs-dist/cmaps/UniKS-*.bcmap",
  ],
  { query: "?url", import: "default" },
);

class KoreanData {
  async fetch({ filename }) {
    const load = cmaps[`/node_modules/pdfjs-dist/cmaps/${filename}`];
    if (!load) throw new Error(`없는 파일: ${filename}`);
    const response = await fetch(await load());
    return new Uint8Array(await response.arrayBuffer());
  }
}

// 파일은 브라우저 안에서만 읽음. 서버로 보내지 않음
export const openPdf = async (file, onProgress) =>
  readPages(
    pdfjs,
    { data: new Uint8Array(await file.arrayBuffer()), BinaryDataFactory: KoreanData, useWorkerFetch: false, verbosity: 0 },
    onProgress,
  );
