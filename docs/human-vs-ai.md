# 인간 vs AI

이 학점계산기에는 두 버전이 있어요. 처음 버전은 형진이 배우면서 짰고, 완성본은 그것을 복사해서 형진이 방향을 정하고 AI가 코드 대부분을 썼어요. 이 문서는 커밋 기록, 진행 기록, PR, 코드를 보고 둘을 비교해요. 숫자는 2026년 12월 27일, PR [#18](https://github.com/bae-hyung-jin/dual-major/pull/18)까지예요.

## 한눈에 비교

| | 처음 버전 | 완성본 |
|---|---|---|
| 코드 | [`src/`](https://github.com/bae-hyung-jin/dual-major/tree/fb898229f1be512574538f57941ffa0f7ea5a9c6/src) (`fb89822` 커밋) | [`planner/`](../planner) |
| 만든 기간 | 12월 12일 ~ 23일 | 12월 25일 ~ |
| 만든 방법 | 형진이 먼저 짜고 AI는 힌트. "모르겠다"고 하면 AI가 코드 작성 | 형진이 할 일을 정하고 써 보며 고칠 곳을 말함. 코드 대부분은 AI가 작성 |
| 커밋 | 18개 (13개는 Claude가 공동 작성자) | 21개 (17개는 Claude가 공동 작성자) |
| 크기 | 파일 6개, 490줄 | 파일 100개, 약 8,700줄 |
| 자동 시험 | 없음 | 단위 시험 66개 |
| 기능 | 과목 추가와 삭제, 평점, 영역별 남은 학점 | 왼쪽 기능에 더해 학기별 성적, 성적 가져오기, 학과별 졸업 요건, 교과과정표, 시뮬레이터, 비교과 |

크기는 JS, JSX, CSS만 셌고, 시험 코드와 데이터 파일은 뺐어요.

## 형진이 한 일

- **문제 찾기:** 다른 학점계산기로는 주전공, 복수전공, 교양을 각각 얼마나 채웠는지 보기 어렵다는 점에서 시작했어요 ([12월 12일 기록](https://github.com/bae-hyung-jin/dual-major/blob/fb898229f1be512574538f57941ffa0f7ea5a9c6/docs/2026-12-12-progress.md)).
- **방향 정하기:** 평점 계산은 이미 다른 서비스에 있어서, 영역별 졸업 요건을 차별점으로 잡았어요 ([12월 23일 기록](https://github.com/bae-hyung-jin/dual-major/blob/fb898229f1be512574538f57941ffa0f7ea5a9c6/docs/2026-12-23-progress.md)).
- **처음 버전 만들기:** 입력칸, 과목 표, 평점 계산, 저장, 영역별 진행 막대까지 갔어요. F 과목이 이수 학점에 들어가던 것, 학점에 글자를 넣으면 합계가 깨지던 것 같은 버그도 이 단계에서 고쳤는데, 그 커밋에는 Claude도 공동 작성자로 있어요.
- **써 보고 고칠 곳 짚기:** 다음 단계 버튼 [#5](https://github.com/bae-hyung-jin/dual-major/pull/5), 대치과목 [#9](https://github.com/bae-hyung-jin/dual-major/pull/9), 새 창이 계속 열리는 문제 [#13](https://github.com/bae-hyung-jin/dual-major/pull/13), 북마크 하나로 합치기 [#14](https://github.com/bae-hyung-jin/dual-major/pull/14)가 이렇게 나왔어요.
- **선 긋기:** 비용이 드는 방법, 브라우저 확장 프로그램, 교칙에 어긋나는 일은 하지 않기로 했어요. `main`에 합칠지도 매번 직접 정했어요.

## AI가 한 일

- **완성본 코드와 시험:** `planner/`의 코드 대부분과 단위 시험을 썼어요.
- **학교 자료 옮기기:** 안내서 PDF에서 학과별 졸업 학점을 뽑고, 형진이 저장해 준 학과 화면에서 과목표를 옮겼어요.
- **문서:** 공부 노트, 퀴즈, README, 진행 기록은 Claude가 공동 작성자로 남아 있어요.
- **틀린 것:** 2022년 과목표 자리에 2026년 과목을 넣었다가 학교 표와 맞춰 보고 바꿨어요 [#16](https://github.com/bae-hyung-jin/dual-major/pull/16). 메뉴를 고치다가 하위 메뉴가 안 눌리는 버그도 만들었어요 ([#10](https://github.com/bae-hyung-jin/dual-major/pull/10)에서 생기고 [#11](https://github.com/bae-hyung-jin/dual-major/pull/11)에서 고침).

## 각각 무엇에 좋았나

- **처음 버전:** 코드가 짧아서 한 줄씩 따라갈 수 있어요. 진행 기록에 `reduce`, `filter`, state처럼 그때 배운 개념이 남아 있고, [공부 노트](https://github.com/bae-hyung-jin/dual-major/tree/fb898229f1be512574538f57941ffa0f7ea5a9c6/docs/study)와 [퀴즈](https://github.com/bae-hyung-jin/dual-major/tree/fb898229f1be512574538f57941ffa0f7ea5a9c6/docs/quiz)도 이 코드로 만들었어요.
- **완성본:** 짧은 기간에 기능을 넓게 채웠고, 고칠 때마다 시험으로 확인할 수 있어요. 대신 코드가 처음 버전의 약 18배라 전부 읽고 이해하기는 더 어려워요.

## 기록만으로는 알 수 없는 것

- 커밋 작성자는 모두 형진의 계정이에요. 그래서 어느 줄을 누가 썼는지는 작성자 이름으로 알 수 없어요.
- 처음 버전에서 `src/`를 고친 커밋 10개 중 5개에 Claude가 공동 작성자로 있어요. 처음 버전에도 AI가 도운 코드가 섞여 있다는 뜻이에요.
- 완성본 커밋 중 4개(12월 26일 밤)에는 AI 표시가 없어요. 누가 썼는지 커밋에는 안 적혀 있어요.
