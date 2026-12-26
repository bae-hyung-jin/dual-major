// 학과 홈페이지의 "교과과정표" 메뉴 주소. 2026년 12월에 학과마다 메뉴에서 확인함.
// 경영학부는 "교과과정표" 메뉴가 없어서 "교육과정" 메뉴를 씀.
// 이름이 바뀐 학과는 지금 홈페이지가 어디인지 분명할 때만 이어 주고, 아니면 넣지 않음
const PAGES = [
  [/^국어교육과$/, "koredu/3005"],
  [/^영어교육과$/, "englishedu/3041"],
  [/^교육학과$/, "swedu/3077"],
  [/^유아교육과$/, "swchildedu/3113"],
  [/^윤리교육과$/, "ethics/3149"],
  [/^사회교육과$/, "sseducation/3185"],
  [/^역사교육과$/, "history/3221"],
  [/^수학교육과$/, "mathedu/3257"],
  [/^생물교육과$/, "bioedu/3293"],
  [/^체육교육과$/, "physicaledu/3329"],
  [/^음악교육과$/, "musicedu/3365"],
  [/^경영학(과|부 경영학전공)$/, "business/4710"],
  [/^(회계학과|경영학부 회계학전공)$/, "accounting/4850"],
  [/^(무역학과|경영학부 무역학전공)$/, "swutrade/4931"],
  [/^경영학부$/, "sob/9666"],
  [/^항공(관광|서비스)학과$/, "air/3805"],
  [/^(경찰학부 |경찰행정학과$|경찰소방학부 경찰)/, "police/3732"],
  [/^(경찰소방학부 )?소방행정학과$/, "fire/3769"],
  [/^응급구조학과$/, "paramedicine/10848"],
  [/^사회복지학/, "socialwelfare/5231"],
  [/^아동복지학과$/, "childwelfare/8271"],
  [/^상담심리학과$/, "counseling/8465"],
  [/^호텔외식조리학/, "fsca/8683"],
  [/^식품영양학과$/, "nutrition/3509"],
  [/식품공학(과|전공)$/, "fse/5195"],
  [/제약공학(과|전공)$/, "swpse/5159"],
  [/^환경공학과$/, "enveng/3696"],
  [/바이오코스메틱학과$/, "cosmetics/3437"],
  [/뷰티학과$/, "beauty/3473"],
  [/^헬스케어운동학과$/, "healthcare/3660"],
  [/^레저스포츠학/, "leisure/3841"],
  [/^(미디어콘텐츠학부|멀티미디어학)/, "multimedia/9647"],
  [/^웹툰콘텐츠학과$/, "webtoon/8812"],
  [/^디자인학과$/, "swdesign/3917"],
  [/^건축학과$/, "architecture/3877"],
  [/^광고홍보학과$/, "adpr/3401"],
  [/^패션의류학과$/, "fashion/3953"],
  [/컴퓨터공학(과|전공)$/, "computer/9992"],
  [/^AI소프트웨어학과$/, "it/9199"],
  [/^K-culture학부 글로벌비즈니스전공$/, "kculture/10775"],
  [/^K-culture학부 글로벌스포츠전공$/, "kculture/10783"],
  [/^K-culture학부 글로벌커뮤니케이션전공$/, "kculture/10777"],
  [/^K-culture학부 글로벌한국어전공$/, "kculture/10785"],
];

const ALLOWED_PATHS = new Set(PAGES.map(([, slug]) => `/${slug}/subview.do`));

export function getCurriculumPage(department) {
  const found = PAGES.find(([pattern]) => pattern.test(department));
  return found ? `https://www.seowon.ac.kr/${found[1]}/subview.do` : null;
}

export function isAllowedCurriculumPath(path) {
  return ALLOWED_PATHS.has(String(path ?? ""));
}
