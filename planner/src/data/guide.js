// 학교 안내서에서 읽은 졸업 이수학점과 교양필수 과목. guide.json은 `npm run guide -- 안내서.pdf`로 만듦
import { unpackGuide } from "../lib/guideData.js";
import packed from "./guide.json" with { type: "json" };

export const APP_GUIDE = unpackGuide(packed);
