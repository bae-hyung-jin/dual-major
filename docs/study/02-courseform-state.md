# 02. 상태(state)와 저장

파일: `src/components/CourseForm.jsx`의 `CourseForm` 함수 윗부분 (`useState`, `useEffect`)과 입력칸

## state란

**state**는 컴포넌트가 기억하는 값이에요. state가 바뀌면 React가 화면을 **다시 그려요**.
그냥 `let` 변수는 값을 바꿔도 화면이 다시 그려지지 않아요. 화면에 보여야 하는 값은 state로 만들어요.

```jsx
const [credit, setCredit] = useState("");
```

- `credit`: 지금 값
- `setCredit`: 값을 바꾸는 함수. `setCredit("3")`을 부르면 `credit`이 `"3"`이 되고 화면이 다시 그려져요.
- `useState("")`: 처음 값은 빈 글자 `""`
- `[a, b] = ...`는 **배열 구조 분해**예요. `useState`가 `[값, 바꾸는함수]` 배열을 돌려주는 걸 두 이름으로 나눠 받아요.

이 파일의 state는 5개예요.

| state | 처음 값 | 뜻 |
|---|---|---|
| `courses` | 저장된 과목 목록, 없으면 `[]` | 표에 보이는 과목들 |
| `credit` | `""` | 학점 입력칸 |
| `grade` | `""` | 성적 입력칸 |
| `name` | `""` | 과목명 입력칸 |
| `area` | `"주전공"` | 영역 드롭다운 |

## courses의 처음 값: 함수로 넘기기

```jsx
const [courses, setCourses] = useState(() => {
  return JSON.parse(localStorage.getItem("courses")) || [];
});
```

- `localStorage.getItem("courses")`: 브라우저에 저장해 둔 글자를 꺼내요. 처음 쓰는 사람이면 `null`이에요.
- `JSON.parse(...)`: 저장된 글자 `'[{"name":"글쓰기",...}]'`를 다시 배열로 바꿔요. `JSON.parse(null)`은 `null`이에요.
- `|| []`: 앞이 `null`처럼 "없음"이면 빈 배열 `[]`을 써요.
- **왜 함수 `() => {...}`로 넘기나요?** 컴포넌트는 화면이 다시 그려질 때마다 처음부터 다시 실행돼요. 값을 바로 넣으면 그때마다 `localStorage`를 읽어요. 함수로 넘기면 React가 **맨 처음 한 번만** 실행해요.

## useEffect로 저장하기

```jsx
useEffect(() => {
  localStorage.setItem("courses", JSON.stringify(courses));
}, [courses]);
```

- `useEffect(할일, [지켜볼값])`: 화면을 그린 **다음에**, 지켜볼 값이 바뀌었을 때만 `할일`을 실행해요.
- 여기서는 `courses`가 바뀔 때마다(추가, 삭제, 영역 변경) 저장해요.
- `JSON.stringify(courses)`: 배열을 글자로 바꿔요. `localStorage`는 **글자만** 저장할 수 있어서요.
- 그래서 새로고침해도 과목이 남아 있어요.

## 입력칸: value와 onChange

```jsx
<input placeholder="학점: " value={credit} onChange={(e) => setCredit(e.target.value)} />
```

- `value={credit}`: 입력칸에 보이는 글자를 state `credit`으로 정해요.
- `onChange`: 사용자가 한 글자 칠 때마다 실행돼요. `e.target.value`가 입력칸의 새 글자예요.
- 둘을 같이 쓰면 **입력칸과 state가 항상 같은 값**이 돼요. 이런 입력칸을 "제어 컴포넌트"라고 불러요.
- 덕분에 `setCredit("")`만 하면 입력칸이 비워져요. `handleAddCourse`가 과목을 추가한 뒤 이렇게 입력칸을 비워요.
- 입력칸의 값은 **항상 글자(string)**예요. `3`을 쳐도 `"3"`이에요. 계산할 때 `parseFloat`이나 `Number`로 숫자로 바꾸는 이유예요.

영역 드롭다운 `<select value={area} onChange={(e) => setArea(e.target.value)}>`도 같은 방식이에요.

## 자주 하는 실수

- **실제로 났던 버그**: `area`의 처음 값을 `""`로 두었더니, 드롭다운에는 "주전공"이 보이는데 실제 값은 `""`였어요. `<option value="">`가 없으면 브라우저가 첫 번째 option을 **보여만** 주기 때문이에요. 처음 값을 `"주전공"`으로 바꿔서 화면과 값을 맞췄어요.
- `value`만 쓰고 `onChange`를 빼먹으면 입력칸에 글자가 안 쳐져요.
- 다른 사이트나 손으로 `localStorage`에 깨진 글자가 들어가 있으면 `JSON.parse`가 에러를 내서 화면이 하얗게 돼요. 지금은 흔한 일이 아니라 막지 않았어요.

## 연습

1. 브라우저 개발자 도구(F12) → Application → Local Storage에서 `courses` 값을 찾아 보세요. 과목을 추가하거나 삭제할 때 바뀌는지 보세요.
2. `useEffect` 안에 `console.log("저장", courses.length)`를 넣고, 과목명 입력칸에 글자를 칠 때는 왜 안 찍히는지 생각해 보세요.

👉 [퀴즈 02 풀기](../quiz/02-courseform-state.md)
