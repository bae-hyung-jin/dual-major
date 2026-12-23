# 01. 앱이 화면에 뜨기까지

파일: `index.html`, `src/main.jsx`, `src/App.jsx`, `src/components/Nav.jsx`

## 큰 그림: 화면이 뜨는 순서

```
index.html  →  main.jsx  →  App.jsx  →  Nav.jsx, CourseForm.jsx
(빈 상자)      (상자에 앱을 넣음)   (화면 뼈대)    (각 부분)
```

1. 브라우저가 `index.html`을 열어요. 안에는 빈 상자 `<div id="root"></div>` 하나뿐이에요.
2. 같은 파일의 `<script type="module" src="/src/main.jsx">`가 `main.jsx`를 실행해요.
3. `main.jsx`가 `root` 상자를 찾아서 그 안에 `<App />`을 그려요.
4. `App`이 `Navbar`, 제목, `CourseForm`을 차례로 그려요.

## main.jsx

```jsx
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- `document.getElementById('root')`: `index.html`의 빈 상자를 찾아요.
- `createRoot(...).render(...)`: 그 상자 안에 React 화면을 그리기 시작해요.
- `StrictMode`: 개발할 때만 실수를 더 잘 잡아 주는 감시 모드예요. 화면에는 아무것도 안 그려요.
  - 개발 모드에서는 일부 코드를 일부러 두 번 실행해서 문제를 찾아요. `console.log`가 두 번 찍혀도 버그가 아니에요.

## App.jsx

```jsx
import CourseForm from "./components/CourseForm";
import Navbar from "./components/Nav";
import "./App.css"

function App(){
  return (
    <div className="App">
      <Navbar />
      <h1>학점계산기</h1>
      <CourseForm />
    </div>
  );
}

export default App;
```

- **컴포넌트**: 화면 조각을 돌려주는(return) 함수예요. 이름은 **대문자로 시작**해야 해요. 소문자로 시작하면 React가 `<div>` 같은 HTML 태그로 착각해요.
- **import / export default**
  - `Nav.jsx` 맨 끝의 `export default Nav;`는 "이 파일의 대표는 `Nav` 함수"라는 뜻이에요.
  - `import Navbar from "./components/Nav";`는 그 대표를 가져와서 이 파일에서는 `Navbar`라고 부르겠다는 뜻이에요. `export default`로 내보낸 건 가져올 때 이름을 마음대로 붙일 수 있어요.
  - `import "./App.css"`처럼 `from` 없이 쓰면 CSS 파일을 그냥 적용만 해요.
- **`className`**: JSX에서는 HTML의 `class` 대신 `className`을 써요. `class`는 자바스크립트에서 이미 쓰는 단어라서요.

## JSX 바깥 태그는 하나

`return` 안 JSX는 **맨 바깥 태그가 하나**여야 해요. 함수는 값을 하나만 돌려줄 수 있기 때문이에요.

```jsx
// 틀림: 맨 바깥에 <select>와 <div>가 나란히 두 개
return (
  <select>...</select>
  <div>...</div>
);

// 맞음: 하나의 <div>로 감쌈
return (
  <div>
    <select>...</select>
    <div>...</div>
  </div>
);
```

감싸는 `<div>`가 화면에 남는 게 싫으면 빈 태그 `<>...</>`(Fragment)를 써도 돼요.

## Nav.jsx

```jsx
function Nav() {
  return (
    <nav className="Nav">
      <button>메인</button>
      <button>평점 계산</button>
      <button>졸업 요건</button>
    </nav>
  );
}
```

- 버튼 3개에 아직 `onClick`이 없어서 눌러도 아무 일도 안 일어나요. 다음 단계(설정창, 페이지 나누기)에서 연결할 자리예요.

## 자주 하는 실수

- **실제로 났던 버그**: `CourseForm`의 `return`에 `<select>`를 `<div>`와 나란히 두어서 빌드가 깨졌어요. 에러 문구는 `Adjacent JSX elements must be wrapped in an enclosing tag`였어요.
- `</div>`를 하나 더 쓰거나 하나 빼먹어도 비슷한 에러가 나요. 에러가 가리키는 줄 근처에서 **여는 태그와 닫는 태그 개수**를 세어 보세요.
- 컴포넌트 이름을 소문자(`function nav()`)로 쓰면 `<nav />`가 HTML 태그로 그려져요.

## 연습

1. `App.jsx`의 `<h1>` 아래에 `<p>복수전공 졸업 요건 계산기</p>`를 넣어 보세요. 그다음 `<div className="App">`을 지워서 어떤 에러가 나는지 보고 다시 되돌려 보세요.
2. `Nav.jsx`의 첫 번째 버튼에 `onClick={() => alert("메인")}`을 붙여서 눌러 보세요.

👉 [퀴즈 01 풀기](../quiz/01-main-app-nav.md)
