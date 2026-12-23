# 퀴즈 04. 학점·평점 계산

📖 공부 문서: [04. 학점·평점 계산](../study/04-courseform-calc.md) · [퀴즈방으로](README.md)

모든 문제는 아래 지어낸 과목 4개를 써요. 학점은 입력칸에서 온 **글자**예요.

```js
const courses = [
  { name: "웹프로그래밍", credit: "3", grade: "A+", area: "주전공" },
  { name: "글쓰기",       credit: "2", grade: "P",  area: "교양필수" },
  { name: "자료구조",     credit: "3", grade: "F",  area: "복수전공" },
  { name: "영어회화",     credit: "2", grade: "B",  area: "교양선택" },
];
```

---

### 1. 🔮 결과 예측

```js
const gpaCourses = courses.filter((c) => c.grade !== "P");
gpaCourses.length
```

<details>
<summary>정답과 해설</summary>

**정답:** `3`

P인 글쓰기만 빠지고 웹프로그래밍, 자료구조, 영어회화가 남아요.

</details>

---

### 2. 🔮 결과 예측

`totalCredits`(이수 학점)는 얼마일까요?

```js
courses.filter((c) => c.grade !== "F").reduce((sum, c) => sum + parseFloat(c.credit), 0)
```

<details>
<summary>정답과 해설</summary>

**정답:** `7`

F인 자료구조(3학점)만 빠져요. `3 + 2 + 2 = 7`이에요. P인 글쓰기는 이수한 과목이라 들어가요.

</details>

---

### 3. 💬 이유 설명

`reduce(..., 0)`에서 끝의 `0`을 빼면 어떤 상황에서 에러가 날까요?

<details>
<summary>정답과 해설</summary>

**정답:** 과목이 하나도 없을 때(빈 배열)요. `TypeError`가 나요.

처음값이 없으면 `reduce`는 배열의 첫 항목을 처음값으로 쓰려고 해요. 빈 배열에는 첫 항목이 없어서 에러가 나요. 그리고 지금 코드처럼 항목이 객체라면, 첫 항목(과목 객체)이 처음값이 되어 계산도 엉망이 돼요.

</details>

---

### 4. 🔮 결과 예측

평균 평점 `gpa`는 얼마일까요? 결과의 **자료형**(숫자인지 글자인지)도 맞혀 보세요.

```js
// gpaCredits = 8, totalGradePoints = 4.5*3 + 0*3 + 3.0*2
const gpa = gpaCredits ? (totalGradePoints / gpaCredits).toFixed(2) : 0;
```

<details>
<summary>정답과 해설</summary>

**정답:** `"2.44"` (글자)

`totalGradePoints`는 `13.5 + 0 + 6 = 19.5`이고 `19.5 / 8 = 2.4375`예요. `toFixed(2)`가 소수 둘째 자리까지 반올림하면서 **글자**로 바꿔요. F는 0점으로 평균을 깎아요.

</details>

---

### 5. 🔮 결과 예측

```js
"3" + 1
"3" * 4.5
parseFloat("3") + 1
```

<details>
<summary>정답과 해설</summary>

**정답:** `"31"`, `13.5`, `4`

`+`는 한쪽이 글자면 이어 붙이기를 해요. `*`는 글자를 숫자로 바꿔서 곱해요. 학점이 글자로 저장돼 있어서 더할 때는 `parseFloat`이 꼭 필요해요.

</details>

---

### 6. 🔮 결과 예측

```js
getAreaCredits("교양")
getAreaCredits("복수전공")
```

<details>
<summary>정답과 해설</summary>

**정답:** `4`, `0`

`"교양필수"`와 `"교양선택"`이 둘 다 `startsWith("교양")`에 걸려서 `2 + 2 = 4`예요. 복수전공은 자료구조 하나뿐인데 F라서 빠져서 `0`이에요.

</details>

---

### 7. ✏️ 빈칸 채우기

영역 없이 저장된 옛 과목(`area`가 `undefined`)이 있어도 에러가 나지 않게 하세요.

```js
.filter((c) => c.area____startsWith(name))
```

<details>
<summary>정답과 해설</summary>

**정답:** `?.`

`undefined.startsWith(...)`는 `TypeError`로 앱이 멈춰요. `c.area?.startsWith(...)`는 `c.area`가 없으면 `undefined`를 돌려주고, `filter`가 그 과목을 빼요.

</details>

---

### 8. 🐞 버그 찾기 (오늘 실제로 났던 버그)

F를 받은 3학점 과목을 넣었더니 총 학점과 영역 학점이 3씩 늘었어요. 어디를 고쳐야 할까요?

```js
const totalCredits = courses.reduce((sum, c) => sum + parseFloat(c.credit), 0);
```

<details>
<summary>정답과 해설</summary>

**정답:** `reduce` 앞에 `.filter((c) => c.grade !== "F")`를 넣어요. `getAreaCredits`에도 같은 `filter`를 넣어요.

F는 이수하지 못한 과목이라 졸업 학점에 들어가면 안 돼요. 다만 평균 평점 계산(`gpaCourses`)에는 그대로 둬요. F도 평균은 깎아야 하니까요.

</details>
