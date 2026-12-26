# 코드 공부 노트

학점계산기 코드를 파일과 기능별로 나눠서 설명한 문서예요. 각 문서 끝에 짝이 되는 퀴즈가 있어요.

줄 번호는 코드가 바뀌면 틀어지니까, 문서에서는 **함수나 변수 이름**으로 위치를 가리켜요. 에디터에서 `Ctrl + F`로 그 이름을 찾으면 돼요.

여기서 설명하는 코드는 처음 버전이에요. 2026년 12월 27일에 저장소에서 지워서, [그때 커밋](https://github.com/bae-hyung-jin/dual-major/tree/fb898229f1be512574538f57941ffa0f7ea5a9c6)에서 볼 수 있어요. PC에서 직접 바꿔 보려면 `git switch --detach fb89822`로 그때로 가고, 끝나면 `git switch main`으로 돌아오세요.

## 추천 공부 순서

| 순서 | 문서 | 다루는 코드 | 퀴즈 |
|---|---|---|---|
| 1 | [앱이 화면에 뜨기까지](01-main-app-nav.md) | `index.html`, `main.jsx`, `App.jsx`, `Nav.jsx` | [퀴즈 01](../quiz/01-main-app-nav.md) |
| 2 | [상태(state)와 저장](02-courseform-state.md) | `useState`, `useEffect`, `localStorage`, 입력칸 | [퀴즈 02](../quiz/02-courseform-state.md) |
| 3 | [과목 추가와 입력 검사](03-courseform-add-check.md) | `handleAddCourse` | [퀴즈 03](../quiz/03-courseform-add-check.md) |
| 4 | [학점·평점 계산](04-courseform-calc.md) | `gpaCourses`, `totalCredits`, `gpa`, `getAreaCredits` | [퀴즈 04](../quiz/04-courseform-calc.md) |
| 5 | [화면 그리기](05-courseform-render.md) | 표, 삭제 버튼, 표 안 select, 진행 막대 | [퀴즈 05](../quiz/05-courseform-render.md) |
| 6 | [CSS 배치](06-app-css.md) | `App.css` | [퀴즈 06](../quiz/06-app-css.md) |

## 공부하는 법

1. 문서를 읽으면서 실제 파일을 옆에 열어 두세요.
2. 문서 끝의 **연습**을 직접 바꿔 보고, `npm run dev`로 화면에서 확인해 보세요.
   - 연습을 시작하기 전에 `git status`로 커밋 안 한 작업이 없는지 먼저 확인하세요.
   - 연습이 끝나면 에디터의 `Ctrl + Z`로 되돌리세요. `git checkout -- src` 같은 명령은 커밋 안 한 다른 작업까지 지워 버려요.
3. [퀴즈방](../quiz/README.md)에서 같은 번호의 퀴즈를 풀어요. 틀린 문제는 퀴즈방 체크리스트에 적어 두세요.
