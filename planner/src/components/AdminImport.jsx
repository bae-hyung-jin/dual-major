import { useState } from "react";
import { describeAdminError, getAdminCurriculumTargets, requestAdminImport } from "../lib/adminClient";

// 관리자 전용 성적·비교과(선택 시 교과과정표) 자동 가져오기.
// Vercel 환경변수 ADMIN_ID에 등록된 내 학번일 때만 동작하고, 비밀번호는 보내자마자 입력칸에서 비움
function AdminImport({ settings, onReceive, onClose }) {
  const targets = getAdminCurriculumTargets(settings);
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [targetPath, setTargetPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const id = studentId.trim();
    const secret = password;
    setPassword("");
    if (!id || !secret) return;

    const picked = targets.find((t) => t.path === targetPath);
    setBusy(true);
    setIsError(false);
    setStatus("학교 사이트에서 성적과 비교과를 가져오고 있어요. 잠시만 기다려 주세요.");

    const answer = await requestAdminImport({
      id,
      password: secret,
      ...(picked ? { curriculumPath: picked.path, curriculumYear: picked.year } : {}),
    });
    setBusy(false);

    if (!answer?.grades) {
      setIsError(true);
      setStatus(describeAdminError(answer));
      return;
    }

    setStudentId("");
    const warnings = [];
    if (answer.extraError) warnings.push(`비교과는 못 가져왔어요: ${describeAdminError(answer.extraError)}`);
    if (answer.curriculumError) warnings.push(`교과과정표는 못 가져왔어요: ${describeAdminError(answer.curriculumError)}`);
    const warningText = warnings.join(" ");
    setStatus(warningText);
    setIsError(warnings.length > 0);

    onReceive(
      {
        grades: answer.grades,
        ...(answer.extra ? { extra: answer.extra } : {}),
        ...(answer.curriculum ? { curriculum: answer.curriculum } : {}),
      },
      warningText,
    );
  };

  return (
    <form className="admin-form" onSubmit={handleSubmit} autoComplete="off">
      <div className="field-grid two">
        <label className="field">
          <span>학번</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={100}
            value={studentId}
            disabled={busy}
            onChange={(e) => setStudentId(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>비밀번호</span>
          <input
            type="password"
            autoComplete="off"
            maxLength={100}
            value={password}
            disabled={busy}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
      </div>
      {targets.length > 0 && (
        <label className="field">
          <span>교과과정표도 같이 가져오기 (선택)</span>
          <select value={targetPath} disabled={busy} onChange={(e) => setTargetPath(e.target.value)}>
            <option value="">성적·비교과만 가져오기</option>
            {targets.map((target) => (
              <option key={target.path} value={target.path}>{target.label} 교과과정표 같이 읽기</option>
            ))}
          </select>
        </label>
      )}
      <div className="button-row">
        <button type="submit" className="main-btn" disabled={busy}>
          {busy ? "가져오는 중..." : "가져오기"}
        </button>
        {onClose && (
          <button type="button" className="sub-btn" disabled={busy} onClick={onClose}>닫기</button>
        )}
      </div>
      {status && (
        <p className={isError ? "error" : "hint"} role="status">{status}</p>
      )}
      <p className="hint">
        관리자로 등록된 학번만 사용할 수 있어요. 학번과 비밀번호는 학교 사이트 로그인에 한 번만 쓰이고 저장되지 않아요.
      </p>
    </form>
  );
}

export default AdminImport;