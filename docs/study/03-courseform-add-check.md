# 03. 과목 추가와 입력 검사

파일: `src/components/CourseForm.jsx`의 `handleAddCourse` 함수와 맨 위 `gradepoint` 변환표

## gradepoint 변환표

```js
const gradepoint = {
  "A+": 4.5,
  "A": 4.0,
  // ...
  "F": 0.0,
};
```

- 성적 글자를 평점 숫자로 바꾸는 **객체**예요. `gradepoint["B+"]`는 `3.5`예요.
- 컴포넌트 함수 **밖**에 둔 이유: 바뀌지 않는 값이라 화면이 다시 그려질 때마다 새로 만들 필요가 없어요.
- `P`(패스)는 평점이 없어서 표에 넣지 않았어요.

## handleAddCourse 전체 흐름

"추가" 버튼을 누르면 실행돼요. 위에서 아래로 검사하다가 걸리면 `return`으로 바로 끝나요.

```js
const handleAddCourse = () => {
  const cleanGrade = grade.trim().toUpperCase();          // 1. 성적 정리
  if (!(cleanGrade in gradepoint) && cleanGrade !== "P") { // 2. 성적 검사
    alert("유효하지 않은 성적입니다.");
    return;
  }

  if (!(Number(credit) > 0)) {                             // 3. 학점 검사
    alert("학점은 숫자로 입력해 주세요.");
    return;
  }

  if (name && credit && grade) {                           // 4. 빈칸 검사
    setCourses([...courses, { name, credit, grade: cleanGrade, area }]); // 5. 추가
    setName("");                                           // 6. 입력칸 비우기
    setCredit("");
    setGrade("");
    setArea("주전공");
  }
};
```

### 1. 성적 정리

- `trim()`: 앞뒤 공백을 지워요. `" b+ "` → `"b+"`
- `toUpperCase()`: 대문자로 바꿔요. `"b+"` → `"B+"`
- 그래서 사용자가 소문자나 공백을 섞어 쳐도 변환표 키와 맞아요.

### 2. 성적 검사: `in`

- `"B+" in gradepoint`: 객체에 그 **키가 있는지** 확인해요. 있으면 `true`예요.
- **왜 `gradepoint[cleanGrade]`로 검사하지 않나요?** `gradepoint["F"]`는 `0`이에요. `0`은 if문에서 "없음(falsy)"으로 취급돼서 F까지 막혀요. 그래서 값이 아니라 키가 있는지를 봐요.
- `&& cleanGrade !== "P"`: 변환표에 없어도 P면 통과시켜요.
- 조건을 말로 읽으면 "변환표에도 없고, P도 아니면 막는다"예요.

### 3. 학점 검사: `Number(credit) > 0`

- `Number("3")`은 `3`, `Number("abc")`는 `NaN`(숫자가 아님)이에요.
- `NaN`은 무엇과 비교해도 `false`예요. 그래서 `NaN > 0`도 `false`이고, 앞에 `!`가 붙어 검사에 걸려요.
- 빈 칸 `""`은 `Number("")`가 `0`이라서, `0`이나 음수와 함께 `0 > 0`이 `false`가 되어 막혀요.

### 4~5. 추가: 스프레드 `...`

```js
setCourses([...courses, { name, credit, grade: cleanGrade, area }]);
```

- `[...courses, 새과목]`: 기존 과목을 **펼쳐서 복사**하고 끝에 새 과목을 붙인 **새 배열**이에요.
- **왜 `courses.push(새과목)`을 쓰지 않나요?** `push`는 기존 배열을 직접 바꿔요. React는 state가 **새 배열로 바뀌었는지**를 보고 다시 그려요. 같은 배열을 고치면 바뀐 걸 알아채지 못해요.
- `{ name, credit, ... }`는 `{ name: name, credit: credit, ... }`의 줄임말이에요. 변수 이름과 키 이름이 같으면 한 번만 써도 돼요.
- `grade: cleanGrade`: 사용자가 친 글자 말고, 정리한 글자를 저장해요.

## 자주 하는 실수

- **실제로 났던 버그 1: 빈 과목.** `setCourses(...)`가 if문 **밖**에 한 번 더 있었어요. 그래서 과목명이 비어 있어도 추가됐어요. 밖에 있던 줄을 지워서 고쳤어요.
  - 다 채웠을 때는 두 번 불려도 과목이 한 번만 들어가요. 두 호출 모두 누르기 전의 같은 `courses`로 똑같은 새 배열을 만들기 때문이에요.
- **실제로 났던 버그 2: 학점에 글자.** 학점 검사가 없을 때 `abc`를 넣으면 합계가 전부 `NaN`이 되었어요. 3번 검사를 넣어서 고쳤어요.
- `alert`만 쓰고 `return`을 빼먹으면, 알림창이 뜬 뒤에도 아래 코드가 계속 실행돼서 과목이 추가돼요.

## 연습

1. 2번 성적 검사의 조건을 `!gradepoint[cleanGrade] && cleanGrade !== "P"`로 바꿔 보세요. F를 입력하면 어떻게 되는지 보고 원래대로 돌려 놓으세요.
2. 학점이 6보다 크면 "학점은 6 이하로 입력해 주세요."라고 막는 검사를 3번 아래에 추가해 보세요.

👉 [퀴즈 03 풀기](../quiz/03-courseform-add-check.md)
