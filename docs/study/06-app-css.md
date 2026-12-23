# 06. CSS 배치

파일: `src/App.css`

## 선택자 복습

| 쓰는 법 | 고르는 것 | 예 |
|---|---|---|
| `h1` | 그 태그 전부 | 맨 위 제목 "학점계산기" |
| `.course-form` | `className="course-form"`인 요소 | 입력칸 줄 |
| `.course-form input` | `.course-form` **안에 있는** `input` | 입력칸 3개 |
| `.Nav button:hover` | 마우스를 올린 동안의 버튼 | 메뉴 버튼 |

- `.course-table { th, td { ... } }`처럼 규칙 안에 규칙을 넣는 건 **CSS 중첩**이에요. `.course-table th, .course-table td`와 같은 뜻이에요. 최신 브라우저는 그대로 읽어요.

## flex: 가로로 나란히

```css
.course-form {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
}
```

- `display: flex`: 안의 요소(입력칸, select, 버튼)를 **가로로** 나란히 놓아요.
- `justify-content`: 가로 방향 정렬이에요.
  - `center`: 가운데 모음
  - `space-between`: 양 끝에 붙이고 사이를 벌림
  - `space-around`: 각 요소 양옆에 같은 여백
- `align-items: center`: 세로 방향 가운데 맞춤이에요. 높이가 다른 버튼과 입력칸의 중심선이 맞아요.
- `gap: 10px`: 요소 사이 간격이에요.

이 프로젝트에서 쓰는 곳:

| 규칙 | justify-content | 결과 |
|---|---|---|
| `.course-form` | `center` | 입력칸 줄을 가운데로 |
| `.gpa` | `space-around` | 총 학점, 총 평점, 평균 평점을 고르게 |
| `.area-text` | `space-between` | 영역 이름은 왼쪽 끝, 숫자는 오른쪽 끝 |

## flex: 1과 min-width: 0

```css
.course-form input {
  flex: 1;
  min-width: 0;
}
```

- `flex: 1`: 버튼과 select가 자리를 차지하고 **남은 자리를 입력칸끼리 똑같이** 나눠 가져요.
- `min-width: 0`: flex 안의 입력칸은 기본으로 "내용보다 작아지지 않으려고" 해요. 그러면 600px 밖으로 삐져나올 수 있어서, 0까지 줄어들어도 된다고 알려 줘요.

## 600px 가운데 정렬

```css
.course-form {
  width: 600px;
  margin: 0 auto;
}
```

- `width: 600px`로 폭을 정하고, `margin: 0 auto`로 좌우 여백을 **자동으로 똑같이** 나눠서 가운데에 놓아요.
- `margin: 0 auto`는 "위아래 0, 좌우 auto"예요. 값이 2개면 `세로 가로` 순서예요.
- 입력칸 줄, 표(`.course-table`), 제목(`.section-title`), 합계(`.gpa`), 영역 상자(`.area`)를 모두 600px로 맞춰서 왼쪽 끝과 오른쪽 끝이 한 줄로 맞아요.

## box-sizing: border-box

```css
.area {
  box-sizing: border-box;
  width: 600px;
  padding: 10px;
  border: 1px solid #ddd;
}
```

- 기본값(`content-box`)에서 `width`는 **안쪽 내용**의 폭이에요. 실제 폭은 `600 + 안쪽여백 10×2 + 테두리 1×2 = 622px`가 돼요.
- `border-box`를 쓰면 `width: 600px`에 안쪽 여백과 테두리가 **포함**돼서 정확히 600px이 돼요. 그래서 위의 표와 끝이 맞아요.

## hover와 모양

```css
.delete-btn:hover {
  border-color: #e5484d;
  color: #e5484d;
}
```

- `:hover`: 마우스를 올린 동안만 적용돼요. 삭제 버튼은 올리면 빨갛게 변해서 "누르면 지워진다"는 걸 알려 줘요.
- `cursor: pointer`: 마우스 모양을 손가락으로 바꿔서 누를 수 있다는 걸 보여 줘요.
- `border-radius: 8px`: 모서리를 둥글게 해요. 입력칸, 버튼, select를 모두 8px로 맞췄어요.
- `font-family: inherit`: select는 기본으로 시스템 글꼴을 써요. 부모 글꼴을 물려받으라고 알려서 페이지 글꼴과 맞춰요.

## 진행 막대

```css
.bar {
  height: 10px;
  background-color: #e5e5e5;
  border-radius: 5px;
  overflow: hidden;
}
.bar-fill {
  height: 100%;
  background-color: #333;
}
```

- `.bar`: 회색 바탕 막대예요.
- `.bar-fill`: 검은 채움이에요. 너비는 CSS가 아니라 JSX의 `style={{ width: ... }}`가 정해요(05번 문서).
- `height: 100%`: 부모(`.bar`) 높이 10px을 꽉 채워요.
- `overflow: hidden`: 안쪽 채움이 바깥의 둥근 모서리를 넘어 그려지지 않게 잘라요.

## 자주 하는 실수

- **실제로 났던 문제**: `.area`에 `padding`과 `border`가 있어서 표보다 22px 넓게 삐져나왔어요. `box-sizing: border-box`로 맞췄어요.
- `justify-content: ____;`처럼 잘못된 값을 쓰면 에러는 안 나고 그 줄만 **조용히 무시**돼요. 화면이 이상하면 개발자 도구(F12)의 Styles 창에서 줄이 그어진 속성을 찾아보세요.
- `margin: 20px auto` 다음에 `margin-top: 20px`을 따로 쓰는 등 같은 속성을 두 번 쓰면 **나중에 쓴 것**이 이겨요. `.gpa`에 이런 중복이 있는데 지금은 값이 같아서 문제없어요.

## 연습

1. `.area`에서 `box-sizing: border-box;`를 지우고 표와 끝이 어떻게 어긋나는지 보세요. 다시 되돌려 놓으세요.
2. `.gpa`의 `justify-content`를 `space-between`, `center`로 바꿔 보면서 차이를 비교해 보세요.

👉 [퀴즈 06 풀기](../quiz/06-app-css.md)
