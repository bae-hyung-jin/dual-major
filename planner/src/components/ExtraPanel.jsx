import { useEffect, useRef, useState } from "react";
import { getPercent } from "../lib/calc";
import { isPhone } from "../lib/device";
import { getExtraRows, SEMS_URL } from "../lib/extra";
import ExtraGuide from "./ExtraGuide";
import ExtraImport from "./ExtraImport";
import MethodTabs from "./MethodTabs";
import NumberField from "./NumberField";
import PasteGuide from "./PasteGuide";
import SchoolLink from "./SchoolLink";

// 비교과 영역과 CUKI 마일리지: 지금까지 한 만큼을 넣으면 남은 만큼을 보여 줌.
// received = 북마크나 붙여 넣기로 가져온 것(연결이 끊겼으면 null, 없으면 undefined)
function ExtraPanel({ extra, setExtra, received, onImportDone }) {
  const [message, setMessage] = useState("");
  const top = useRef(null);
  const isReceived = received !== undefined;
  const rows = getExtraRows(extra);
  const change = (name, part) => setExtra({ ...extra, [name]: { ...extra[name], ...part } });

  // 북마크로 받았으면 확인할 것이 보이게 이 자리로 내려옴
  useEffect(() => {
    if (isReceived) top.current?.scrollIntoView?.({ block: "center" });
  }, [isReceived]);

  const addReceived = (items) => {
    setExtra({ ...extra, ...Object.fromEntries(items.map(({ name, required, done }) => [name, { required, done }])) });
    setMessage("학교에서 가져온 숫자로 바꿨어요.");
    onImportDone();
  };

  const form = (
    <div className="settings">
      <fieldset>
        <legend>지금까지 한 만큼</legend>
        <div className="field-grid">
          {rows.map(({ name, unit, done }) => (
            <NumberField key={name} label={`${name} (${unit})`} value={done} onChange={(value) => change(name, { done: value })} />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>졸업 기준</legend>
        <div className="field-grid">
          {rows.map(({ name, unit, required }) => (
            <NumberField key={name} label={`${name} 기준 (${unit})`} value={required} onChange={(value) => change(name, { required: value })} />
          ))}
        </div>
      </fieldset>
      <p className="hint">기준은 학교 SEMS+의 비교과 졸업인증 화면(2026년 12월)과 같아요. 내 화면에 적힌 기준이 다르면 여기서 고쳐 주세요.</p>
    </div>
  );

  return (
    <>
      <div ref={top}>
        {isReceived && <ExtraImport received={received} onAdd={addReceived} onDone={onImportDone} />}
        {message && <p className="notice plain" role="status">{message}</p>}
      </div>
      <div className="area">
        {rows.map(({ name, unit, required, done, left }) => (
          <div key={name} className="area-row">
            <div className="area-text">
              <strong>{name}</strong>
              <span className="area-sub">{done} / {required}</span>
              <span className={left > 0 ? "left" : "left done"}>{left > 0 ? `${left}${unit} 남음` : "다 채웠어요"}</span>
            </div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${getPercent(done, required)}%` }} />
            </div>

          </div>
        ))}
      </div>
      <details className="import" open={received === null}>
        <summary>한 만큼 넣기</summary>
        <MethodTabs
          label="비교과 넣는 방법"
          start={received === null || isPhone() ? "form" : "paste"}
          methods={[
            {
              id: "paste",
              name: "붙여 넣기",
              content: (
                <PasteGuide>
                  <li><SchoolLink href={SEMS_URL}>SEMS+</SchoolLink>에 로그인하고 인증 &gt; 내 인증 현황 &gt; 비교과 졸업인증을 열어요.</li>
                </PasteGuide>
              ),
            },
            { id: "school", name: "북마크 (PC)", content: <ExtraGuide /> },
            { id: "form", name: "직접 입력", content: form },
          ]}
        />
      </details>
    </>
  );
}

export default ExtraPanel;
