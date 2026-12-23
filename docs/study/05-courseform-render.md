# 05. 화면 그리기

파일: `src/components/CourseForm.jsx`의 `return (...)` 부분: 표(`course-table`), 삭제 버튼, 표 안 select, 합계(`gpa`), 영역 상자(`area`)

## JSX 안에서 자바스크립트 쓰기: `{ }`

```jsx
<h2>총 학점: {totalCredits}</h2>
```

- JSX 안에서 `{ }`로 감싸면 그 안은 자바스크립트예요. 변수, 계산, 함수 호출을 넣을 수 있어요.
- JSX 안 주석은 `{/* 주석 */}`으로 써요. 태그 밖 일반 자바스크립트 자리에서는 `//`도 돼요.

## map으로 표 줄 만들기

```jsx
{courses.map((c, i) => (
  <tr key={i}>
    <td>{c.name}</td>
    <td>{c.credit}</td>
    ...
  </tr>
))}
```

- `map`은 배열의 각 항목을 다른 것으로 바꾼 **새 배열**을 만들어요. 여기서는 과목 하나를 `<tr>` 한 줄로 바꿔요.
- `c`는 과목 하나, `i`는 몇 번째인지(0부터)예요.
- `(c, i) => ( ... )`처럼 화살표 뒤를 **소괄호**로 감싸면 그 안의 JSX를 바로 돌려줘요. 중괄호 `{ }`로 감싸면 `return`을 따로 써야 해요.
- **`key`**: React가 줄을 구별하는 이름표예요. 없으면 콘솔에 경고가 떠요.
  - 지금은 `key={i}`(순서)를 써요. 중간 줄을 지우면 뒤 줄들의 순서가 한 칸씩 당겨져서, 입력 중인 칸이 있는 표에서는 엉뚱한 줄과 섞일 수 있어요. 나중에 과목마다 고유 `id`를 붙이면 더 안전해요.

## 조건에 따라 다르게 보여 주기

```jsx
<td>{c.grade === "P" ? "-" : gradepoint[c.grade]}</td>
<td>{c.grade === "P" ? "-" : gradepoint[c.grade] * c.credit}</td>
```

- 삼항 연산자로 P면 `-`, 아니면 평점을 보여 줘요. P는 변환표에 없어서 그냥 쓰면 빈칸(`undefined`)이 돼요.
- `gradepoint[c.grade] * c.credit`: `c.credit`이 글자 `"3"`이어도 `*`는 숫자로 바꿔서 계산해요.

## 삭제 버튼

```jsx
<button className="delete-btn" onClick={() => setCourses(courses.filter((_, index) => index !== i))}>삭제</button>
```

- 누른 줄의 번호 `i`만 **빼고** 나머지로 새 배열을 만들어요.
- `_`: 쓰지 않는 값을 받는 자리라는 뜻의 이름이에요. 여기서는 과목 내용은 필요 없고 `index`만 필요해서요.
- `onClick={() => ...}`처럼 **함수로 감싸야** 해요. `onClick={setCourses(...)}`라고 쓰면 화면을 그리는 순간 바로 실행돼요.

## 표 안 select: map과 스프레드로 한 줄만 바꾸기

```jsx
<select
  value={c.area || ""}
  onChange={(e) =>
    setCourses(courses.map((course, index) =>
      index === i ? { ...course, area: e.target.value } : course
    ))
  }
>
  <option value="">선택</option>
  <option value="주전공">주전공</option>
  ...
</select>
```

- `c.area || ""`: 영역 없이 저장된 옛 과목은 `c.area`가 `undefined`라서 `""`을 써요. 그러면 `<option value="">선택</option>`이 보여요.
- `courses.map(...)`: 모든 과목을 돌면서
  - 바꾼 줄(`index === i`)이면 `{ ...course, area: 새값 }`
  - 나머지는 `course` 그대로
- `{ ...course, area: 새값 }`: `course`의 값을 전부 복사한 뒤 `area`만 **덮어쓴** 새 객체예요. 뒤에 쓴 키가 이겨요.
- 원래 과목 객체를 직접 바꾸지(`c.area = 새값`) 않고 새 배열, 새 객체를 만드는 이유는 03번의 `push`와 같아요. React가 바뀐 걸 알아채게 하려고요.

## 영역 상자와 진행 막대

```jsx
<div className="area">
  {Object.keys(required).map((name) => (
    <div className="area-row" key={name}>
      <div className="area-text">
        <strong>{name}</strong>
        <span>{getAreaCredits(name)} / {required[name]} (남은 학점 {Math.max(0, required[name] - getAreaCredits(name))})</span>
      </div>
      <div className="bar">
        <div
          className="bar-fill"
          style={{ width: `${Math.min(100, (getAreaCredits(name) / required[name]) * 100)}%` }}
        />
      </div>
    </div>
  ))}
</div>
```

- `Object.keys(required)`: 객체의 키만 모은 배열 `["주전공", "복수전공", "교양"]`이에요. 이걸 `map`으로 돌려서 영역마다 한 줄을 만들어요.
- `key={name}`: 영역 이름은 겹치지 않으니 이름표로 딱 맞아요.
- `Math.max(0, 필요 - 들은)`: 필요 학점보다 많이 들으면 빼기 결과가 음수가 돼요. `0`과 비교해 큰 쪽을 써서 음수가 안 나오게 해요.
- 진행 막대: 회색 `.bar` 안에 검은 `.bar-fill`이 있고, `.bar-fill`의 **너비(%)**가 들은 비율이에요.
  - `(들은 / 필요) * 100`: 36 중 9면 `25`예요.
  - `Math.min(100, ...)`: 45학점을 들으면 125%가 되니 100에서 멈춰요.
- `style={{ width: ... }}`: 바깥 `{ }`는 "자바스크립트 시작", 안쪽 `{ }`는 CSS 값을 담은 **객체**예요.
- `` `${숫자}%` ``: 백틱(`` ` ``) 글자 안에 `${ }`로 값을 끼워 넣는 **템플릿 문자열**이에요. `25`가 `"25%"`가 돼요.

## 자주 하는 실수

- **실제로 났던 버그: map이 사라짐.** 진행 막대로 바꾸다가 `<div className="area">`와 `{Object.keys(required).map((name) => (` 줄이 지워졌어요. 그러자 `name`이 영역 이름이 아니라 과목명 입력칸의 state `name`을 가리켰어요. 닫는 `</div>`까지 빠져서 빌드도 깨졌어요.
- **빈칸 `____`를 남긴 채 저장.** 빌드는 통과하지만, `____`를 변수 이름으로 읽어서 화면을 그릴 때 `ReferenceError`로 앱이 멈춰요.
- `map` 안에서 `key`를 빼먹으면 콘솔에 경고가 떠요.

## 연습

1. 표의 성적 칸에서 F면 글자를 빨갛게 보여 주세요. 힌트: `style={{ color: c.grade === "F" ? "red" : "black" }}`
2. 진행 막대가 100%가 되면 `.bar-fill` 색을 초록으로 바꿔 보세요. `style` 객체에 `backgroundColor`를 넣으면 돼요.

👉 [퀴즈 05 풀기](../quiz/05-courseform-render.md)
