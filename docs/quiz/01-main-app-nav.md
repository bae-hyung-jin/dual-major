# 퀴즈 01. 앱이 화면에 뜨기까지

📖 공부 문서: [01. 앱이 화면에 뜨기까지](../study/01-main-app-nav.md) · [퀴즈방으로](README.md)

---

### 1. 💬 화면이 뜨는 순서

`index.html`, `App.jsx`, `main.jsx`, `CourseForm.jsx`를 브라우저가 실행하는 순서대로 나열해 보세요.

<details>
<summary>정답과 해설</summary>

**정답:** `index.html` → `main.jsx` → `App.jsx` → `CourseForm.jsx`

`index.html`의 `<script>`가 `main.jsx`를 부르고, `main.jsx`가 `<App />`을 그리고, `App`이 그 안에서 `<CourseForm />`을 그려요.

</details>

---

### 2. ✏️ 빈칸 채우기

`index.html`의 빈 상자를 찾아서 앱을 그리는 코드예요. 빈칸을 채우세요.

```jsx
createRoot(document.____('root')).render(<App />)
```

<details>
<summary>정답과 해설</summary>

**정답:** `getElementById`

`index.html`에 `<div id="root"></div>`가 있어요. id로 요소를 찾는 함수가 `getElementById`예요.

</details>

---

### 3. 🐞 버그 찾기

아래 코드는 빌드가 안 돼요. 이유와 고치는 법을 쓰세요.

```jsx
function CourseForm() {
  return (
    <select>...</select>
    <div>...</div>
  );
}
```

<details>
<summary>정답과 해설</summary>

**정답:** `return` 안의 맨 바깥 태그가 두 개(`<select>`, `<div>`)예요. 하나의 `<div>`나 `<>...</>`로 감싸야 해요.

함수는 값을 하나만 돌려줄 수 있어요. 오늘 실제로 이 버그가 났고, 에러 문구는 `Adjacent JSX elements must be wrapped in an enclosing tag`였어요. `<select>`를 입력줄 `<div>` 안으로 옮겨서 고쳤어요.

</details>

---

### 4. 💬 이름이 달라도 되는 이유

`Nav.jsx`는 `export default Nav;`로 내보내는데, `App.jsx`는 `import Navbar from "./components/Nav";`로 가져와요. 이름이 다른데 왜 동작할까요?

<details>
<summary>정답과 해설</summary>

**정답:** `export default`로 내보낸 건 파일의 "대표" 하나라서, 가져오는 쪽에서 이름을 마음대로 붙일 수 있어요.

`App.jsx` 안에서는 `Nav` 함수를 `Navbar`라는 이름으로 부르는 거예요. 헷갈리지 않게 보통은 같은 이름을 써요.

</details>

---

### 5. ✏️ 빈칸 채우기

JSX에서 CSS 클래스를 붙이는 코드예요.

```jsx
<nav ____="Nav">
```

<details>
<summary>정답과 해설</summary>

**정답:** `className`

`class`는 자바스크립트에서 이미 쓰는 단어라서 JSX에서는 `className`을 써요.

</details>

---

### 6. 🔮 결과 예측

컴포넌트 이름을 소문자로 바꿨어요. 화면에 무엇이 그려질까요?

```jsx
function nav() {
  return <p>메뉴</p>;
}

// App 안에서
<nav />
```

<details>
<summary>정답과 해설</summary>

**정답:** "메뉴"가 보이지 않아요. 빈 HTML `<nav>` 태그만 그려져요.

React는 소문자로 시작하는 태그를 HTML 태그로 봐요. 그래서 우리가 만든 `nav` 함수를 부르지 않아요. 컴포넌트 이름은 꼭 대문자로 시작해야 해요.

</details>
