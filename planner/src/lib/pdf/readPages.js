// PDF의 쪽마다 글자와 선의 위치를 꺼냄.
// PDF에는 "표"나 "칸"이 없고, 어디에 어떤 글자를 쓰고 어디에 선을 그으라는 명령만 들어 있음
import { readLines } from "./readLines.js";

const MAX_PAGES = 200;

export async function readPages(pdfjs, options, onProgress = () => {}) {
  const task = pdfjs.getDocument(options);
  try {
    const pdf = await task.promise;
    const count = Math.min(pdf.numPages, MAX_PAGES);
    const pages = [];
    for (let number = 1; number <= count; number++) {
      onProgress(number, count);
      const page = await pdf.getPage(number);
      // PDF는 왼쪽 아래가 (0, 0)이고 쪽이 돌아가 있기도 함. 이 변환을 거치면
      // 눈에 보이는 방향 그대로, 왼쪽 위가 (0, 0)인 좌표가 됨
      const { transform } = page.getViewport({ scale: 1 });
      const { items } = await page.getTextContent();
      const operators = await page.getOperatorList();
      pages.push({
        number,
        texts: items.filter((item) => item.str?.trim()).map((item) => toBox(pdfjs, item, transform)),
        lines: readLines(operators, pdfjs.OPS, transform),
      });
      page.cleanup(); // 쪽이 많아도 메모리가 계속 쌓이지 않게
    }
    return { pages, cut: pdf.numPages > MAX_PAGES };
  } finally {
    await task.destroy();
  }
}

// 글자 조각의 가운데 위치(x, y)와 왼쪽·오른쪽 끝, 글자 크기
function toBox(pdfjs, item, view) {
  const [a, b, c, d, startX, startY] = pdfjs.Util.transform(view, item.transform);
  const size = Math.hypot(c, d) || 10;
  const wide = Math.hypot(a, b) || 1;
  const dx = a / wide; // 글자가 나아가는 방향. 보통은 오른쪽이라 (1, 0)
  const dy = b / wide;
  const width = Math.abs(dx) * item.width + Math.abs(dy) * size;
  // (startX, startY)는 글자 밑줄의 시작점. 글자 몸통의 가운데는 밑줄에서 글자 크기의 0.35배쯤 위
  const x = startX + (dx * item.width) / 2 + dy * size * 0.35;
  const y = startY + (dy * item.width) / 2 - dx * size * 0.35;
  return { text: item.str, x, y, left: x - width / 2, right: x + width / 2, size };
}
