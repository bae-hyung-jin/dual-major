# 퀴즈 06. CSS 배치

📖 공부 문서: [06. CSS 배치](../study/06-app-css.md) · [퀴즈방으로](README.md)

---

### 1. ✏️ 빈칸 채우기

영역 이름은 왼쪽 끝, 숫자는 오른쪽 끝에 붙이세요.

```css
.area-text {
  display: flex;
  justify-content: ____;
}
```

<details>
<summary>정답과 해설</summary>

**정답:** `space-between`

양 끝에 붙이고 사이를 벌려요. `center`는 가운데로 모으고, `space-around`는 각 요소 양옆에 같은 여백을 줘요.

</details>

---

### 2. 🔮 결과 예측

`box-sizing`이 기본값(`content-box`)일 때, 이 상자의 실제 화면 폭은 몇 px일까요?

```css
.area {
  width: 600px;
  padding: 10px;
  border: 1px solid #ddd;
}
```

<details>
<summary>정답과 해설</summary>

**정답:** `622px`

기본값에서 `width`는 안쪽 내용 폭이에요. 좌우 안쪽 여백 `10 × 2`와 좌우 테두리 `1 × 2`가 더해져요. `box-sizing: border-box`를 넣으면 정확히 600px이 돼요.

</details>

---

### 3. 💬 이유 설명

`margin: 0 auto;`가 상자를 가운데에 놓는 이유는 무엇일까요? (`width`는 600px로 정해져 있어요)

<details>
<summary>정답과 해설</summary>

**정답:** 값 두 개는 "위아래 0, 좌우 auto"예요. 좌우가 `auto`면 브라우저가 남는 여백을 **양쪽에 똑같이** 나눠서 가운데가 돼요.

`width`가 정해져 있어야 남는 여백이 생겨요. 폭이 꽉 차 있으면 가운데로 옮길 여백이 없어요.

</details>

---

### 4. 💬 이유 설명

입력칸에 `width: 200px` 대신 `flex: 1; min-width: 0;`을 쓴 이유는 무엇일까요?

<details>
<summary>정답과 해설</summary>

**정답:** `flex: 1`은 버튼과 select가 쓰고 **남은 자리를 입력칸끼리 똑같이** 나눠 가져요. 그래서 줄 전체가 600px에 딱 맞아요.

`width: 200px` × 3개에 select와 버튼까지 더하면 600px을 넘어요. `min-width: 0`은 입력칸이 내용 때문에 더 작아지지 않으려고 버티다가 600px 밖으로 삐져나오는 걸 막아요.

</details>

---

### 5. 🐞 버그 찾기

모서리를 둥글게 했는데, 안쪽 검은 채움의 모서리가 각지게 튀어나와 보여요. `.bar`에 무엇을 넣어야 할까요?

```css
.bar {
  height: 10px;
  background-color: #e5e5e5;
  border-radius: 5px;
}
.bar-fill {
  height: 100%;
  background-color: #333;
}
```

<details>
<summary>정답과 해설</summary>

**정답:** `overflow: hidden;`

`.bar`의 둥근 모서리 밖으로 나가는 자식(`.bar-fill`)의 부분을 잘라 줘요.

</details>

---

### 6. 🔮 결과 예측

`justify-content: ____;`처럼 빈칸을 남긴 채 저장하면 어떻게 될까요?

<details>
<summary>정답과 해설</summary>

**정답:** 에러는 안 나고 그 줄만 **조용히 무시**돼요. 기본 정렬(왼쪽부터 차례로 붙임)이 적용돼요.

CSS는 모르는 값을 만나면 그 속성만 버리고 나머지를 계속 읽어요. 개발자 도구(F12)의 Styles 창에서 줄이 그어진 속성으로 찾을 수 있어요.

</details>

---

### 7. ✏️ 빈칸 채우기

삭제 버튼에 마우스를 올렸을 때만 빨갛게 하세요.

```css
.delete-btn____ {
  border-color: #e5484d;
  color: #e5484d;
}
```

<details>
<summary>정답과 해설</summary>

**정답:** `:hover`

`:hover`는 마우스를 올린 동안만 적용돼요. 지우는 버튼이라는 걸 색으로 미리 알려 줘요.

</details>
