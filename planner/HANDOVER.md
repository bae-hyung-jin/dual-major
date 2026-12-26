# 서원대 학점계산기 전체 정리 및 인수인계

이 문서 하나만 읽으면 지금까지 만든 구조와 **2026년 12월 26일에 새로 추가한 기능들**까지 한눈에 파악하고 이어서 개발할 수 있어요.

---

## 1. 한눈에 보기

복수전공·단수전공 학생이 졸업까지 남은 학점을 **영역별로**(주전공, 복수전공, 교양) 확인하는 학점계산기예요. 에브리타임 같은 서비스는 평점만 보여 줘서, 영역별 졸업요건과 전공 필수·이수 확인이 차별점이에요.

세 가지 버전이 있어요. (2026년 12월 27일에 원본 앱의 코드는 저장소에서 지웠어요. [지우기 전 코드](https://github.com/bae-hyung-jin/dual-major/tree/fb898229f1be512574538f57941ffa0f7ea5a9c6). 아래에 나오는 원본 이야기는 그 전 기록이에요.)

| 이름 | 무엇 | 위치 |
|---|---|---|
| **원본 앱** | 형진이 직접 짜면서 공부하는 앱. 설정 화면 만들기 전에 멈춰 둠 | 저장소 맨 위(`/`), https://seowon-credit.vercel.app |
| **완성본** | 기능을 다 채워 실제 서비스로 쓰는 버전 | 저장소의 `planner/`, https://seowon-credit-planner.vercel.app |
| **나만 쓰는 버전** | 집 안 네트워크에서 학번·비밀번호로 성적·비교과·교과과정표를 읽어 오는 개인 서버 | 라즈베리파이의 `~/my-planner` (공개 저장소에 올리지 않음) |

- **저장소:** https://github.com/bae-hyung-jin/dual-major (**공개 저장소**라 학번, 비밀번호, 비밀 열쇠는 절대 코드에 넣지 않아요.)
- **배포:** `main` 브랜치에 합치면 Vercel이 자동으로 다시 배포해요.
- **기술:** React 19, Vite 8, JavaScript, 브라우저 `localStorage`, Vercel Serverless Functions(서울 리전 `icn1`). 데이터베이스는 따로 없어요.

---

## 2. 2026년 12월 26일 새로 완성한 것

헷갈리기 쉬운 오늘 작업 내용을 네 가지로 정리했어요.

### ① 서원대 전 학과·전 학번 교과과정표 자동 가져오기 (일반 학생 모두 사용 가능)
- **무엇:** `설정`에서 주전공·복수전공과 입학 연도를 고르기만 하면, 로그인 없이도 학교 학과 홈페이지(`subview.do`)에서 그 연도의 교과과정표를 알아서 찾아 채워 줘요.
- **학교 서버 보호(7일 캐시):** 한 번 읽어 온 `(학과, 입학 연도)` 표는 **Vercel CDN에 7일 동안 캐시**돼요. 같은 학과·학번의 첫 학생이 열 때만 학교 페이지에서 1초 간격으로 조용히 읽고, 두 번째 학생부터는 학교 서버에 요청을 보내지 않고 캐시에서 바로 보여 줘요.
- **수동 다시 받기:** `교과과정표` 화면의 **[자동 가져오기]** 버튼을 누르면 비웠던 표도 다시 불러올 수 있어요.
- **관련 파일:** `planner/api/curriculum.js`, `planner/src/lib/autoCurriculum.js`, `planner/src/data/curriculumPages.js`

### ② 2022년 컴퓨터공학전공 교과과정표 기본 내장
- **무엇:** `소프트웨어학부 컴퓨터공학전공` 2022년 표(41과목)를 앱 안에 기본 데이터로 넣었어요.
- 이제 2022년 `미디어콘텐츠학부 멀티미디어전공`(42과목) + `소프트웨어학부 컴퓨터공학전공`(41과목) 조합은 네트워크 요청조차 없이 즉시 떠요. 복수전공으로 고르면 `전필·전선`을 `복필·복선`으로 알아서 바꿔 줘요.
- **관련 파일:** `planner/src/data/presets.js`

### ③ Vercel 완성본에 '관리자' 전용 성적·비교과 가져오기 추가
- **왜 관리자만 되게 했나:** 다수 학생의 포털 비밀번호를 한 서버(집 PC나 Vercel)로 받으면 학교 방화벽 IP 차단과 계정 수집(피싱) 오해·교칙 문제가 생겨요. 그래서 일반 학생은 **북마크/붙여넣기**를 쓰고, **관리자(형진) 학번만** 서버 로그인을 허용했어요.
- **어디에 있나:** 모든 화면 맨 아래 `캐시 지우기` 옆의 **[관리자]** 버튼, 또는 `성적 > 성적 넣기 > 관리자` 탭.
- **어떻게 잠갔나:**
  - Vercel 프로젝트(`seowon-credit-planner`)의 보안 환경변수(`Settings > Environment Variables`)에 **`ADMIN_ID`**(관리자 학번, `sensitive` 암호화)를 등록했어요.
  - 입력한 학번이 `ADMIN_ID`와 다르면 **학교 서버에 요청조차 보내지 않고 즉시 거절(`403`)**해요.
  - 세 번 틀리면 학교 계정이 잠기지 않게 10분 동안 쉬어요.
  - 해외 IP 차단을 피하려고 Vercel 함수 실행 위치를 미국(`iad1`)에서 **서울(`icn1`)**로 바꿨어요(`planner/vercel.json`).
- **관련 파일:** `planner/api/admin.js`, `planner/src/lib/adminSchool.js`, `planner/src/lib/adminClient.js`, `planner/src/components/AdminImport.jsx`

### ④ 라즈베리파이(`~/my-planner`) 실제 학교 교과과정표 연결
- 학교 측 허락 확인 후, 연습용 페이지 대신 실제 서원대 학과 페이지(`https://www.seowon.ac.kr/.../subview.do`)에서 교과과정표를 직접 읽어 오도록 연결했어요.
- 실제 학교 페이지가 연도 검색(`POST /sbj/.../list.do`) 뒤에 `302` 응답(`?enc=...`)으로 넘기는 구조를 따라가도록 맞췄고, `미디어콘텐츠학부` 기본 선택 외에 **다른 학과 주소 직접 입력**도 지원해요.

---

## 3. 사용자별 이용 방법 요약

| 누가 | 교과과정표 | 성적·비교과 |
|---|---|---|
| **일반 서원대 학생** (`seowon-credit-planner.vercel.app`) | `설정`에서 학과·연도만 고르면 **자동으로 채워짐** | 학교 사이트에 직접 로그인한 뒤 **북마크 1번 클릭** 또는 **`Ctrl+A` → `Ctrl+C` → `Ctrl+V` 붙여넣기** |
| **관리자(형진) — 집 밖에서** (`seowon-credit-planner.vercel.app`) | 자동 채워짐 (또는 관리자 칸에서 같이 읽기 선택) | 화면 맨 아래 **[관리자]** 버튼 → **학번 + 비밀번호** 입력 |
| **관리자(형진) — 집 안에서** (라즈베리파이 `~/my-planner`) | `교과과정표 자동으로 찾기`에서 학과·연도 선택 | 첫 화면에서 **학번 + 비밀번호** 입력 |

---

## 4. 형진이 정한 개발 규칙

- 원본 앱(`planner/` 밖)은 형진이 먼저 짜고 AI는 힌트만 줘요. "모르겠다"고 할 때만 코드를 써 줘요.
- 완성본을 고칠 때 원본(`planner/` 밖)은 건드리지 않아요.
- `main`에 합치는 것은 매번 형진이 **"합치기"**라고 한 다음에만 해요.
- 돈 드는 방법, 브라우저 확장 프로그램, 복잡한 `.bat` 실행은 쓰지 않아요.
- 교칙에 어긋나는 일이나 개인정보·비밀번호 저장은 하지 않아요.

---

## 5. 완성본(`planner/`) 실행 및 주요 파일

### 로컬 실행 (Node.js 22 이상 권장)

```bash
cd planner
npm install
npm run dev     # 개발 서버
npm test        # 단위 시험
npm run lint    # 코드 검사 (oxlint)
npm run build   # 배포용 빌드
```

### 주요 파일 지도

| 파일 | 하는 일 |
|---|---|
| `api/admin.js` | 관리자(`ADMIN_ID`) 전용 포털 성적·SEMS+ 비교과·교과과정표 가져오기 함수 |
| `api/curriculum.js` | 전 학과 교과과정표 자동 조회 및 Vercel CDN 7일 캐시 함수 |
| `vercel.json` | Vercel 서버리스 함수를 서울 리전(`icn1`)에서 실행하도록 고정 |
| `src/data/guide.json` | 2014~2026년 입학자 학과별 최소 이수학점, 2018년~ 교양필수 |
| `src/data/curriculumPages.js` | 서원대 43개 학과 홈페이지의 교과과정표(`subview.do`) 주소 목록 |
| `src/data/presets.js` | 앱 기본 내장 교과과정표 (2022 멀티미디어 42과목, 2022 컴퓨터공학 41과목, 2026 미디어콘텐츠학부) |
| `src/lib/adminSchool.js` | 포털·SEMS+(RSA 암호화)·학과 홈페이지 통신 및 HTML 표 파싱 |
| `src/lib/autoCurriculum.js` | 설정된 전공·연도에 맞춰 `/api/curriculum`을 호출하고 전공 과목을 골라냄 |
| `src/lib/calc.js` | 학점·평점·졸업 남은 학점 계산 (소수 셋째 자리 버림, 재수강 R 처리 등) |
| `src/lib/pasteImport.js` | 붙여 넣은 내용이 성적·비교과·교과과정표 중 무엇인지 판별 |
| `src/lib/storage.js` | 브라우저 `localStorage`(`seowon-credit:*`) 저장과 백업 파일 |
| `.github/workflows/guide.yml` | 1·2·7·8월 월요일마다 새 강의시간표 안내서를 확인해 PR/이슈 알림 |

---

## 6. Vercel 설정 메모 (`seowon-credit-planner`)

- **환경변수 등록 위치:** https://vercel.com/hjin2/seowon-credit-planner/settings/environment-variables
  - `ADMIN_ID` : 관리자 학번 (쉼표로 여러 개 등록도 가능, `Sensitive`로 저장)
- **함수 리전:** `icn1` (서울)

---

## 7. 라즈베리파이(`~/my-planner`) 관리 메모

- 5분마다 `crontab`이 서버(포트 `8765`)가 켜져 있는지 확인해요.
- **비밀 접속 주소 보기:** `python3 ~/my-planner/server.py link` *(나온 주소의 `key`는 누구에게도 공유 금지)*
- **코드 바꾼 뒤 바로 재시작하기:**
  ```bash
  pkill -f my-planner/server.py; setsid -f /usr/bin/flock -n /home/hyungjin/my-planner/lock /usr/bin/python3 -B /home/hyungjin/my-planner/server.py
  ```

---

## 8. 앞으로 남은 일 / 확인할 것

1. **실제 화면 점검:**
   - 배포된 https://seowon-credit-planner.vercel.app 에서 `[관리자]` 로그인으로 성적·비교과가 잘 들어오는지 확인
   - 일반 학생용 **북마크**와 **붙여 넣기(`Ctrl+A` → `Ctrl+C` → `Ctrl+V`)**를 실제 포털·SEMS+ 화면에서 한 번 눌러 보기
2. **새 학기 안내서 (1월):**
   - 2027년 1학기 강의시간표 안내서가 나오면 GitHub Actions(`guide.yml`)가 PR이나 이슈로 알려 주는지 확인
3. **대치과목:**
   - 학교 전체 목록이 따로 없어 학생이 교과과정표에서 과목마다 직접 적을 수 있게 해 둔 상태
4. **원본 앱 공부 이어가기:**
   - 직접 코딩을 다시 시작할 때는 멈춰 둔 **설정 화면**부터 진행
