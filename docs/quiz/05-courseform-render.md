# 퀴즈 05. 화면 그리기

📖 공부 문서: [05. 화면 그리기](../study/05-courseform-render.md) · [퀴즈방으로](README.md)

---

### 1. 🔮 결과 예측

삭제 버튼과 같은 방식이에요. 결과 배열은 무엇일까요?

```js
[10, 20, 30].filter((_, i) => i !== 1)
```

<details>
<summary>정답과 해설</summary>

**정답:** `[10, 30]`

번호(`i`)가 1인 두 번째 항목만 빠져요. 삭제 버튼은 이렇게 누른 줄 번호만 빼고 새 배열을 만들어요.

</details>

---

### 2. 🐞 버그 찾기

화면이 뜨자마자 과목이 전부 지워져요. 무엇이 잘못됐을까요?

```jsx
<button onClick={setCourses(courses.filter((_, index) => index !== i))}>삭제</button>
```

<details>
<summary>정답과 해설</summary>

**정답:** `onClick`에 함수가 아니라 **함수를 실행한 결과**를 넣었어요. `onClick={() => setCourses(...)}`처럼 화살표 함수로 감싸야 해요.

지금 코드는 화면을 그리는 순간 `setCourses`가 실행돼요. 감싸면 "누르면 실행할 함수"를 넘기게 돼요.

</details>

---

### 3. 🔮 결과 예측

표 안 select와 같은 방식이에요. 결과 배열은 무엇일까요?

```js
["a", "b", "c"].map((x, i) => (i === 1 ? x.toUpperCase() : x))
```

<details>
<summary>정답과 해설</summary>

**정답:** `["a", "B", "c"]`

`map`은 모든 항목을 돌면서 번호가 1인 것만 바꾸고 나머지는 그대로 돌려줘요. 표 안 select도 이렇게 고른 줄만 영역을 바꾼 새 배열을 만들어요.

</details>

---

### 4. 🔮 결과 예측

```js
{ ...{ name: "글쓰기", area: "교양필수" }, area: "교양선택" }
```

<details>
<summary>정답과 해설</summary>

**정답:** `{ name: "글쓰기", area: "교양선택" }`

스프레드로 모든 값을 복사한 뒤, 뒤에 쓴 `area`가 앞의 값을 **덮어써요**. 그래서 과목명은 그대로이고 영역만 바뀌어요.

</details>

---

### 5. 💬 이유 설명

표 안 select의 값을 `value={c.area}`가 아니라 `value={c.area || ""}`로 쓴 이유는 무엇일까요?

<details>
<summary>정답과 해설</summary>

**정답:** 영역 기능을 넣기 전에 저장한 옛 과목은 `c.area`가 `undefined`라서요.

`undefined || ""`는 `""`이에요. 그러면 `<option value="">선택</option>`이 보여서, 사용자가 영역이 아직 없다는 걸 알 수 있어요.

</details>

---

### 6. 🔮 결과 예측

필요 학점 36 중 40학점을 들었을 때와 9학점을 들었을 때, 남은 학점과 막대 너비(%)는 각각 얼마일까요?

```js
Math.max(0, 36 - 들은학점)
Math.min(100, (들은학점 / 36) * 100)
```

<details>
<summary>정답과 해설</summary>

**정답:**
- 40학점: 남은 학점 `0`, 막대 `100`
- 9학점: 남은 학점 `27`, 막대 `25`

40학점이면 `36 - 40 = -4`인데 `Math.max(0, -4)`가 `0`을 골라요. 막대는 `111.1...`인데 `Math.min`이 `100`에서 멈춰요.

</details>

---

### 7. ✏️ 빈칸 채우기

진행 막대 너비를 정하는 코드예요. 숫자 뒤에 `%`를 붙인 글자를 만드세요.

```jsx
style={{ width: ____${Math.min(100, (getAreaCredits(name) / required[name]) * 100)}%____ }}
```

<details>
<summary>정답과 해설</summary>

**정답:** 양쪽 모두 백틱 `` ` ``

백틱으로 감싼 **템플릿 문자열** 안에서 `${ }`로 값을 끼워 넣어요. 계산 결과가 `25`면 `"25%"`가 돼요.

</details>

---

### 8. 🐞 버그 찾기 (오늘 실제로 났던 버그)

영역 상자에 영역 이름 대신 과목명 입력칸에 치던 글자가 보이고, 빌드도 깨졌어요. 무엇이 사라졌을까요?

```jsx
      </div>
      <div className="area-row" key={name}>
        <strong>{name}</strong>
        ...
      </div>
    );
```

<details>
<summary>정답과 해설</summary>

**정답:** 감싸던 `<div className="area">`와 `{Object.keys(required).map((name) => (`, 그리고 닫는 `))}`와 `</div>`가 사라졌어요.

`map`이 없으니 `name`이 `map`이 주는 영역 이름이 아니라, 위에서 만든 과목명 입력칸 state `name`을 가리켜요. 닫는 태그도 모자라서 빌드가 깨졌어요.

</details>
