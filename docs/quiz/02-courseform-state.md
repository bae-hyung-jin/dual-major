# 퀴즈 02. 상태(state)와 저장

📖 공부 문서: [02. 상태(state)와 저장](../study/02-courseform-state.md) · [퀴즈방으로](README.md)

---

### 1. ✏️ 빈칸 채우기

학점 입력칸의 state를 만드는 코드예요. 처음 값은 빈 글자예요.

```jsx
const [credit, ____] = useState(____);
```

<details>
<summary>정답과 해설</summary>

**정답:** `setCredit`, `""`

`useState`는 `[지금값, 바꾸는함수]`를 돌려줘요. 바꾸는 함수 이름은 보통 `set` + 값 이름으로 지어요.

</details>

---

### 2. 🔮 결과 예측

처음 쓰는 사람이라 `localStorage`에 `courses`가 없어요. `courses`의 처음 값은 무엇일까요?

```js
JSON.parse(localStorage.getItem("courses")) || []
```

<details>
<summary>정답과 해설</summary>

**정답:** `[]` (빈 배열)

`getItem`이 `null`을 돌려주고, `JSON.parse(null)`도 `null`이에요. `null || []`는 앞이 "없음"이라서 뒤의 `[]`이 돼요.

</details>

---

### 3. 💬 왜 함수로 넘기나

`useState(JSON.parse(...) || [])` 대신 `useState(() => JSON.parse(...) || [])`처럼 함수로 넘긴 이유는 무엇일까요?

<details>
<summary>정답과 해설</summary>

**정답:** 함수로 넘기면 React가 **맨 처음 한 번만** 실행해요.

컴포넌트는 화면이 다시 그려질 때마다 처음부터 다시 실행돼요. 값을 바로 넣으면 글자를 칠 때마다 `localStorage`를 읽고 `JSON.parse`를 해요. 결과는 버려지지만 일은 계속하는 셈이에요.

</details>

---

### 4. ✏️ 빈칸 채우기

`courses`가 바뀔 때마다 저장하는 코드예요.

```jsx
useEffect(() => {
  localStorage.setItem("courses", JSON.____(courses));
}, [____]);
```

<details>
<summary>정답과 해설</summary>

**정답:** `stringify`, `courses`

`localStorage`는 글자만 저장할 수 있어서 배열을 `JSON.stringify`로 글자로 바꿔요. 두 번째 칸 `[courses]`는 "이 값이 바뀔 때만 실행"이라는 뜻이에요.

</details>

---

### 5. 🔮 결과 예측

과목명 입력칸에 "웹"이라고 한 글자 쳤어요. `useEffect` 안의 저장 코드가 실행될까요?

<details>
<summary>정답과 해설</summary>

**정답:** 실행되지 않아요.

글자를 치면 `name`만 바뀌고 `courses`는 그대로예요. `useEffect`는 `[courses]`가 바뀔 때만 실행돼요. 화면은 다시 그려지지만 저장은 안 해요.

</details>

---

### 6. 🐞 버그 찾기

아래 입력칸은 아무리 쳐도 글자가 안 들어가요. 왜일까요?

```jsx
<input value={credit} />
```

<details>
<summary>정답과 해설</summary>

**정답:** `onChange`가 없어요. `onChange={(e) => setCredit(e.target.value)}`를 붙여야 해요.

`value={credit}`는 "입력칸 글자는 항상 `credit`"이라는 뜻이에요. 글자를 쳐도 `credit`을 바꾸는 코드가 없으니 계속 빈 글자로 돌아가요.

</details>

---

### 7. 🐞 버그 찾기 (오늘 실제로 났던 버그)

드롭다운에는 "주전공"이 보이는데, 아무것도 안 고르고 추가하면 영역이 빈 값으로 저장됐어요. 원인은 무엇일까요?

```jsx
const [area, setArea] = useState("");

<select value={area} onChange={(e) => setArea(e.target.value)}>
  <option value="주전공">주전공</option>
  <option value="복수전공">복수전공</option>
</select>
```

<details>
<summary>정답과 해설</summary>

**정답:** `area`의 처음 값 `""`과 같은 option이 없어요. 브라우저가 첫 번째 option을 **보여만** 줄 뿐, 실제 state는 `""`예요.

처음 값을 `"주전공"`으로 바꿔서 고쳤어요. 추가한 뒤 리셋할 때도 `setArea("주전공")`으로 맞췄어요.

</details>
