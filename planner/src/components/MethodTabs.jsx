import { useState } from "react";

// 넣는 방법 고르기. methods = [{ id, name, content }], start = 처음에 보여 줄 방법의 id.
// 다른 방법을 눌렀다 돌아와도 쓰던 글이 남게, 안 고른 방법은 지우지 않고 숨기기만 함
function MethodTabs({ label, methods, start }) {
  const [picked, setPicked] = useState(start);

  return (
    <>
      <div className="tabs" role="group" aria-label={label}>
        {methods.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            className={id === picked ? "active" : ""}
            aria-pressed={id === picked}
            onClick={() => setPicked(id)}
          >
            {name}
          </button>
        ))}
      </div>
      {methods.map(({ id, content }) => (
        <div key={id} hidden={id !== picked}>{content}</div>
      ))}
    </>
  );
}

export default MethodTabs;
