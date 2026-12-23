# 퀴즈 03. 과목 추가와 입력 검사

📖 공부 문서: [03. 과목 추가와 입력 검사](../study/03-courseform-add-check.md) · [퀴즈방으로](README.md)

문제의 `gradepoint`는 코드와 같은 변환표예요. (`"A+": 4.5` ~ `"F": 0.0`, P는 없음)

---

### 1. 🔮 결과 예측

```js
"b+ ".trim().toUpperCase()
```

<details>
<summary>정답과 해설</summary>

**정답:** `"B+"`

`trim()`이 끝의 공백을 지워서 `"b+"`, `toUpperCase()`가 대문자로 바꿔서 `"B+"`가 돼요.

</details>

---

### 2. 🔮 결과 예측

각각 `true`일까요 `false`일까요?

```js
"F" in gradepoint
"P" in gradepoint
"A0" in gradepoint
```

<details>
<summary>정답과 해설</summary>

**정답:** `true`, `false`, `false`

`in`은 객체에 그 **키**가 있는지 봐요. F는 있고, P와 A0은 변환표에 없어요. 그래서 P는 따로 `cleanGrade !== "P"` 조건으로 통과시켜요. A0은 지금 코드에서 "유효하지 않은 성적"으로 막혀요.

</details>

---

### 3. 💬 이유 설명

성적 검사를 `if (!gradepoint[cleanGrade])`가 아니라 `if (!(cleanGrade in gradepoint))`로 쓴 이유는 무엇일까요?

<details>
<summary>정답과 해설</summary>

**정답:** `gradepoint["F"]`가 `0`이라서요.

`0`은 if문에서 "없음(falsy)"이에요. `!gradepoint["F"]`는 `true`가 되어 F까지 막혀요. 값이 아니라 키가 있는지를 보는 `in`을 쓰면 F도 통과해요.

</details>

---

### 4. 🔮 결과 예측

학점 검사 `if (!(Number(credit) > 0))`에서 각 입력은 **막힐까요**, **통과할까요**?

```js
credit = "abc"
credit = ""
credit = " 3 "
credit = "-3"
```

<details>
<summary>정답과 해설</summary>

**정답:** 막힘, 막힘, 통과, 막힘

- `Number("abc")`는 `NaN`이고, `NaN > 0`은 `false`라서 막혀요.
- `Number("")`는 `0`이고, `0 > 0`은 `false`라서 막혀요.
- `Number(" 3 ")`는 앞뒤 공백을 무시해서 `3`이에요. 통과해요.
- `Number("-3") > 0`은 `false`라서 막혀요.

</details>

---

### 5. ✏️ 빈칸 채우기

기존 과목 뒤에 새 과목을 붙인 **새 배열**로 바꾸는 코드예요.

```js
setCourses([____courses, { name, credit, grade: cleanGrade, area }]);
```

<details>
<summary>정답과 해설</summary>

**정답:** `...`

스프레드 `...courses`가 기존 과목들을 펼쳐서 새 배열에 복사해요. 그 뒤에 새 과목 객체를 붙여요.

</details>

---

### 6. 💬 이유 설명

`courses.push(새과목); setCourses(courses);`로 쓰면 화면이 제대로 바뀌지 않을 수 있어요. 왜일까요?

<details>
<summary>정답과 해설</summary>

**정답:** `push`는 **같은 배열**을 직접 고쳐요. React는 state가 새 배열로 바뀌었는지를 보고 다시 그리는데, 같은 배열이라 바뀐 걸 알아채지 못해요.

그래서 `[...courses, 새과목]`처럼 새 배열을 만들어 넘겨요.

</details>

---

### 7. 🐞 버그 찾기 (오늘 실제로 났던 버그)

과목명을 비워 두고 추가를 눌러도 빈 과목이 들어가요. 어디가 문제일까요?

```js
setCourses([...courses, { name, credit, grade: cleanGrade, area }]);

if (name && credit && grade) {
  setCourses([...courses, { name, credit, grade: cleanGrade, area }]);
  setName("");
}
```

<details>
<summary>정답과 해설</summary>

**정답:** 첫 줄의 `setCourses`가 if문 **밖**에 있어요. 그 줄을 지우면 돼요.

if문 밖에 있으니 빈칸이어도 항상 추가돼요. 다 채우면 if문 안에서 한 번 더 불리지만, 과목은 **한 번만** 들어가요. 두 줄 모두 같은 `courses`(누르기 전 목록)에 새 과목 하나를 붙인 배열을 만들어서, 두 번째 호출이 첫 번째와 똑같은 값으로 덮어쓰기 때문이에요.

</details>

---

### 8. 🐞 버그 찾기

학점에 `abc`를 넣으면 알림창은 뜨는데 과목이 그대로 추가돼요. 무엇이 빠졌을까요?

```js
if (!(Number(credit) > 0)) {
  alert("학점은 숫자로 입력해 주세요.");
}
```

<details>
<summary>정답과 해설</summary>

**정답:** `alert` 다음에 `return;`이 빠졌어요.

`alert`는 알림창만 띄우고, 창을 닫으면 아래 코드가 계속 실행돼요. `return`이 있어야 함수가 거기서 끝나요.

</details>
