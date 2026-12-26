import { EXTRA_ITEMS, readExtraPayload } from "../lib/extra";
import ContactHelp from "./ContactHelp";

// 가져온 비교과를 확인하고 넣기. received = 북마크나 붙여 넣기로 가져온 것(연결이 끊겼으면 null)
function ExtraImport({ received, onAdd, onDone }) {
  const items = readExtraPayload(received);

  if (items.length === 0) {
    return (
      <>
        <p className="error" role="alert">
          학교 화면과 연결되지 않았어요. 학교 화면의 상자에 적힌 숫자를 아래 &ldquo;직접 입력&rdquo;에 넣어 주세요.
        </p>
        <ContactHelp place="메인" problem="비교과를 가져올 때 학교 화면과 연결되지 않았어요." />
      </>
    );
  }

  const missing = EXTRA_ITEMS.filter(({ name }) => !items.some((item) => item.name === name)).map(({ name }) => name);

  return (
    <section className="panel extra-import">
      <p className="answer">학교에서 비교과를 가져왔어요. 맞는지 확인해 주세요.</p>
      <ul className="plain-list">
        {items.map(({ name, unit, required, done }) => (
          <li key={name}>
            <strong>{name}:</strong> {done}{unit} (졸업 기준 {required}{unit})
          </li>
        ))}
      </ul>
      {missing.length > 0 && <p className="hint">읽지 못한 것: {missing.join(", ")}. 아래 &ldquo;직접 입력&rdquo;에 넣어 주세요.</p>}
      <button type="button" className="main-btn" onClick={() => onAdd(items)}>넣기</button>{" "}
      <button type="button" className="sub-btn" onClick={onDone}>취소</button>
    </section>
  );
}

export default ExtraImport;
