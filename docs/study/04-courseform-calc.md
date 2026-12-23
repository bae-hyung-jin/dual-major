# 04. 학점·평점 계산

파일: `src/components/CourseForm.jsx`의 `gpaCourses`, `gpaCredits`, `totalCredits`, `totalGradePoints`, `gpa`, `getAreaCredits`, 맨 위 `required`

## 예시 데이터

아래 설명은 지어낸 과목 4개로 계산해요.

| 과목명 | 학점 | 성적 | 영역 |
|---|---|---|---|
| 웹프로그래밍 | 3 | A+ | 주전공 |
| 글쓰기 | 2 | P | 교양필수 |
| 자료구조 | 3 | F | 복수전공 |
| 영어회화 | 2 | B | 교양선택 |

학점은 입력칸에서 왔기 때문에 `"3"`처럼 **글자**로 저장돼 있어요.

## filter: 조건에 맞는 것만 남기기

```js
const gpaCourses = courses.filter((c) => c.grade !== "P");
```

- `filter`는 배열의 각 항목 `c`에 함수를 실행하고, `true`가 나온 항목만 모아 **새 배열**을 만들어요.
- P는 평점이 없으니 평균 계산에서 빼요. 예시에서는 웹프로그래밍, 자료구조, 영어회화 3개가 남아요.

## reduce: 하나로 모으기

```js
const gpaCredits = gpaCourses.reduce((sum, c) => sum + parseFloat(c.credit), 0);
```

- `reduce((누적값, 항목) => 새누적값, 처음값)`
- 처음 `sum`은 `0`이에요. 항목마다 `sum + 학점`이 다음 `sum`이 돼요.
- 예시: `0 → 3 → 6 → 8`. 결과는 `8`이에요.
- `parseFloat(c.credit)`: 글자 `"3"`을 숫자 `3`으로 바꿔요. 안 바꾸면 `0 + "3"`이 `"03"`처럼 글자 이어 붙이기가 돼요.
- 처음값 `0`을 빼먹으면 빈 배열에서 `TypeError`가 나요. 과목이 하나도 없을 때를 위해 꼭 넣어요.

## P와 F 처리 정리

| 계산 | 변수 | P | F |
|---|---|---|---|
| 평균 평점 | `gpaCourses`, `gpaCredits`, `totalGradePoints` | 뺌 (평점이 없음) | **넣음** (0점으로 평균을 깎음) |
| 이수(졸업) 학점 | `totalCredits`, `getAreaCredits` | **넣음** (이수는 함) | 뺌 (이수 못 함) |

```js
const totalCredits = courses.filter((c) => c.grade !== "F").reduce((sum, c) => sum + parseFloat(c.credit), 0);
```

- `filter` 다음에 바로 `.reduce`를 이어 붙였어요. `filter`가 배열을 돌려주니까 그 배열에 또 `reduce`를 쓸 수 있어요.
- 예시: F인 자료구조를 빼고 `3 + 2 + 2 = 7`이에요.

## 평균 평점

```js
const totalGradePoints = gpaCourses.reduce((sum, c) => sum + gradepoint[c.grade] * parseFloat(c.credit), 0);
const gpa = gpaCredits ? (totalGradePoints / gpaCredits).toFixed(2) : 0;
```

- 과목마다 `평점 × 학점`을 더해요. 예시: `4.5×3 + 0×3 + 3.0×2 = 19.5`
- 평균은 `19.5 / 8 = 2.4375`이고, `toFixed(2)`로 소수 둘째 자리까지 반올림해서 `"2.44"`예요.
- `toFixed`의 결과는 **글자**예요. 화면에 보여 주기만 할 거라 괜찮아요.
- `gpaCredits ? ... : 0`: 과목이 없으면 `gpaCredits`가 `0`이에요. `0`으로 나누면 `NaN`이 되니까 그때는 `0`을 보여 줘요. 이런 `조건 ? 참일때 : 거짓일때`를 **삼항 연산자**라고 해요.

## 영역별 학점: getAreaCredits

```js
const required = { 주전공: 36, 복수전공: 36, 교양: 40 };

const getAreaCredits = (name) =>
  courses
    .filter((c) => c.area?.startsWith(name))
    .filter((c) => c.grade !== "F")
    .reduce((sum, c) => sum + parseFloat(c.credit), 0);
```

- `required`: 영역별 졸업 필요 학점이에요. 교양필수와 교양선택은 `교양` 하나로 묶었어요.
- `getAreaCredits("교양")`처럼 영역 이름을 넣으면 그 영역의 이수 학점을 돌려주는 **함수**예요. 값이 아니라 함수로 만든 이유는 영역 3개에 같은 계산을 쓰려고요.
- `startsWith(name)`: 글자가 `name`으로 **시작하는지** 봐요. `"교양선택".startsWith("교양")`은 `true`라서 교양필수와 교양선택이 둘 다 `교양`에 들어가요.
- `?.` (옵셔널 체이닝): 영역을 넣기 전에 저장한 옛 과목은 `c.area`가 `undefined`예요. `undefined.startsWith(...)`는 `TypeError`로 앱이 멈춰요. `c.area?.startsWith(...)`는 `c.area`가 없으면 그냥 `undefined`를 돌려주고, `filter`는 그걸 `false`로 보고 빼요.
- 예시: `getAreaCredits("교양")`은 `2 + 2 = 4`, `getAreaCredits("복수전공")`은 F라서 `0`이에요.

## 자주 하는 실수

- **실제로 났던 버그: F가 이수 학점에 들어감.** 처음엔 `totalCredits`와 `getAreaCredits`에 F를 빼는 `filter`가 없어서 F 과목도 졸업 학점으로 세어졌어요.
- `parseFloat`을 빼면 학점이 글자끼리 이어 붙어요. `"3" + 1`은 `"31"`이에요. 반대로 `"3" * 4.5`는 `13.5`예요. `*`는 글자를 숫자로 바꿔 주지만 `+`는 이어 붙이기를 먼저 해요.
- `reduce`의 처음값 `0`을 빼먹으면 과목이 없을 때 에러가 나요.

## 연습

1. 성적이 `A+`인 과목의 학점 합계를 구하는 `aPlusCredits`를 `filter`와 `reduce`로 만들고 `<h2>`로 화면에 띄워 보세요.
2. `required`에 `일반선택: 10`을 넣으면 화면의 영역 상자가 어떻게 바뀌는지 보세요. 드롭다운에도 `일반선택`을 넣어야 하는 이유를 생각해 보세요.

👉 [퀴즈 04 풀기](../quiz/04-courseform-calc.md)
