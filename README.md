# 서원대 학점계산기

평균 평점만이 아니라 **졸업까지 영역별로 몇 학점이 남았는지** 보여 주는 학점계산기예요.

👉 [바로 써 보기](https://seowon-credit-planner.vercel.app)

## 왜 만들었나

다른 학점계산기는 평점 계산이 중심이라, 복수전공생은 주전공, 복수전공, 교양을 각각 얼마나 채웠는지 한눈에 보기 어려워요. 그래서 영역별 이수 학점과 남은 학점을 같이 보여 주는 계산기를 만들었어요.

## 할 수 있는 것

- **메인:** 졸업까지 남은 학점을 주전공, 복수전공, 교양으로 나눠 보기. 교양 대영역, 비교과, 평균 평점도 같이
- **성적:** 학기별 과목 넣기와 고치기. 북마크나 붙여 넣기로 학교 포털의 성적 가져오기
- **교과과정표:** 내 전공에서 아직 안 들은 과목과 남은 필수 과목 보기, 대치과목 적기
- **시뮬레이터:** 예상 성적이나 재수강으로 평점이 어떻게 바뀌는지, 목표 평점에 얼마가 필요한지 계산
- **설정:** 단수전공과 복수전공, 입학 연도와 학과 고르기. 필요 학점 직접 고치기, 파일로 저장하고 되살리기

졸업에 필요한 학점은 학교 안내서(2014~2026년 입학)에서 옮겼어요. 전과, 편입, 교직 이수처럼 다른 경우가 있으니 졸업 요건은 학교에서 꼭 확인하세요.

입력한 과목과 성적은 쓰는 브라우저(localStorage)에만 저장돼요.

## 실행하기

Node.js 22 이상이 필요해요.

```bash
git clone https://github.com/bae-hyung-jin/dual-major.git
cd dual-major/planner
npm install
npm run dev
```

터미널에 나오는 주소(보통 http://localhost:5173)를 열면 돼요.

## 기술

React 19, Vite 8, JavaScript, CSS, Vercel

## 문서

- [앱 설명](planner/README.md): 화면별 기능과 코드 구조
- [인간 vs AI](docs/human-vs-ai.md): 처음 버전과 완성본을 어떻게 만들었는지 비교
- [공부 노트](docs/study/README.md): 처음 버전의 코드를 파일과 기능별로 설명
- [퀴즈방](docs/quiz/README.md): 공부 노트와 짝이 맞는 문제
- 진행 기록: [12-12](docs/2026-12-12-progress.md), [12-13](docs/2026-12-13-progress.md), [12-15](docs/2026-12-15-progress.md), [12-23](docs/2026-12-23-progress.md)

처음 버전의 코드는 2026년 12월 27일에 지웠고, [그때 커밋](https://github.com/bae-hyung-jin/dual-major/tree/fb898229f1be512574538f57941ffa0f7ea5a9c6)에서 볼 수 있어요.

## 브랜치 정리 (2026-12-26)

작업용 브랜치 15개를 지우고 `main`만 남겼어요.

- **왜 지웠나:** 15개 모두 PR로 `main`에 합쳐져서, 더 쓰지 않는 브랜치였어요. 이제 `main`만 보면 돼요.
- **바뀐 점:** 브랜치 목록만 짧아졌어요. 코드와 두 사이트(원본, 완성본)는 그대로예요.
- **되살리기:** 필요하면 아래 PR 화면에서 "Restore branch"를 눌러요.

| PR | 지운 브랜치 | 들어온 내용 |
|---|---|---|
| [#1](https://github.com/bae-hyung-jin/dual-major/pull/1) | `add-planner` | 완성본(`planner`)과 새 안내서 확인 Actions |
| [#3](https://github.com/bae-hyung-jin/dual-major/pull/3) | `guide-from-january` | 새 안내서 확인을 1월과 7월부터 시작 |
| [#4](https://github.com/bae-hyung-jin/dual-major/pull/4) | `guide-20262` | 2026년 2학기 안내서 기준으로 바꾸기 |
| [#5](https://github.com/bae-hyung-jin/dual-major/pull/5) | `back-to-main` | 다음 단계 버튼과 돌아가기 |
| [#6](https://github.com/bae-hyung-jin/dual-major/pull/6) | `curriculum-by-major` | 교과과정표를 설정의 전공에 맞추기, 캐시 지우기 |
| [#7](https://github.com/bae-hyung-jin/dual-major/pull/7) | `curriculum-2026` | 교과과정표 가져오기 북마크와 2026년 과목표 |
| [#8](https://github.com/bae-hyung-jin/dual-major/pull/8) | `ux-cleanup` | 겹치는 화면을 합치고 쓰기 쉽게 정리 |
| [#9](https://github.com/bae-hyung-jin/dual-major/pull/9) | `curriculum-edit` | 교과과정표 과목 수정과 대치과목 |
| [#10](https://github.com/bae-hyung-jin/dual-major/pull/10) | `hover-hide` | 2뎁스 메뉴, 마우스 올리기, 목록 접기 |
| [#11](https://github.com/bae-hyung-jin/dual-major/pull/11) | `extra-curricular` | 비교과와 CUKI 마일리지, 하위 메뉴 고침 |
| [#12](https://github.com/bae-hyung-jin/dual-major/pull/12) | `extra-import` | 비교과 가져오기 북마크, 교과과정표 바로 보이기 |
| [#13](https://github.com/bae-hyung-jin/dual-major/pull/13) | `same-tab` | 북마크가 쓰던 탭으로 돌아오기 |
| [#14](https://github.com/bae-hyung-jin/dual-major/pull/14) | `one-bookmark` | 북마크 하나로 성적, 교과과정표, 비교과 가져오기 |
| [#15](https://github.com/bae-hyung-jin/dual-major/pull/15) | `paste` | 학교 화면 붙여 넣기, 내 PC에서 로그인만 하고 가져오기 |
| [#16](https://github.com/bae-hyung-jin/dual-major/pull/16) | `claude/curriculum-2022-multimedia` | 2022년 멀티미디어 교과과정표를 학교 표로 바꾸기 |
