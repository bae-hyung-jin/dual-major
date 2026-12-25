import { useState } from "react";
import { makeBackup, parseBackup } from "../lib/storage";

// 저장한 날짜가 들어간 파일 이름. 예: seowon-credit-2026-12-25.json
const getFileName = () => {
  const now = new Date();
  const two = (n) => String(n).padStart(2, "0");
  return `seowon-credit-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
};

// 과목·설정 등을 파일로 저장하고, 그 파일로 되살리기
function BackupPanel({ data, onRestore }) {
  const [pending, setPending] = useState(null); // 파일에서 읽었지만 아직 바꾸지 않은 데이터
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSave = () => {
    // 글자를 파일(Blob)로 만들고, 그 주소를 가진 링크를 눌러서 내려받게 함
    const url = URL.createObjectURL(new Blob([makeBackup(data)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = getFileName();
    link.click();
    // 바로 지우면 내려받기가 끊기는 브라우저가 있어서 잠깐 뒤에 주소를 정리함
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setMessage("파일로 저장했어요. 브라우저를 비우거나 기기를 바꿀 때 이 파일로 되살릴 수 있어요.");
    setError("");
  };

  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // 같은 파일을 다시 골라도 onChange가 불리게 비움
    if (!file) return;

    const restored = parseBackup(await file.text());
    setPending(restored);
    setMessage("");
    setError(restored ? "" : "이 앱에서 저장한 파일이 아니에요.");
  };

  const handleRestore = () => {
    onRestore(pending);
    setPending(null);
    setMessage("파일의 내용으로 되살렸어요.");
  };

  return (
    <div className="panel">
      <p>과목과 설정은 이 브라우저에만 있어요. 가끔 파일로 저장해 두면 안전해요.</p>
      <div className="button-row">
        <button type="button" className="main-btn" onClick={handleSave}>파일로 저장</button>
        {/* 파일 고르는 칸은 모양을 바꾸기 어려워서, label을 버튼처럼 꾸미고 input은 숨김 */}
        <label className="sub-btn file-btn">
          파일에서 되살리기
          <input type="file" accept=".json,application/json" onChange={handleFile} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="hint" role="status">{message}</p>}
      {pending && (
        <div className="notice">
          <p>
            파일에 과목 {pending.courses.length}개가 있어요. 되살리면 지금 있는 과목 {data.courses.length}개와 설정이
            파일 내용으로 바뀌어요.
          </p>
          <div className="button-row">
            <button type="button" className="main-btn" onClick={handleRestore}>되살리기</button>
            <button type="button" className="sub-btn" onClick={() => setPending(null)}>취소</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default BackupPanel;
