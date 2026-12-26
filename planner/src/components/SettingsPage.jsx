import { getPageLabel } from "../lib/pages";
import BackupPanel from "./BackupPanel";
import ClearPanel from "./ClearPanel";
import DepartmentPanel from "./DepartmentPanel";
import PdfPanel from "./PdfPanel";
import SettingsForm from "./SettingsForm";

const TYPES = [
  ["single", "단수전공", "한 전공만 해요"],
  ["double", "복수전공", "두 전공을 해요"],
];

// 설정: 내 전공(단수·복수전공, 학과, 필요 학점)과 저장된 내 정보(파일, 지우기). 바꾸는 즉시 저장됨
function SettingsPage({
  settings, setSettings, backupData, onRestore, onClearGrades, onClearAll, onApplyGuide, onAddItems, onMove,
  backTo, onBack,
}) {
  return (
    <>
      <button type="button" className="sub-btn" onClick={onBack}>← {getPageLabel(backTo)} 화면으로 돌아가기</button>
      <h2 className="section-title" id="my-major">내 전공</h2>
      <div className="type-row">
        {TYPES.map(([value, label, hint]) => (
          <label key={value} className={settings.majorType === value ? "type active" : "type"}>
            <input
              type="radio"
              name="majorType"
              checked={settings.majorType === value}
              onChange={() => setSettings({ ...settings, majorType: value })}
            />
            <strong>{label}</strong>
            <span>{hint}</span>
          </label>
        ))}
      </div>
      <DepartmentPanel
        settings={settings}
        courseCount={backupData.courses.length}
        onApplyGuide={onApplyGuide}
        onMove={onMove}
      />
      <details className="import" id="credits">
        <summary>필요 학점 직접 고치기</summary>
        <SettingsForm settings={settings} setSettings={setSettings} />
      </details>
      <details className="import">
        <summary>더 새로운 학교 안내서 PDF가 있을 때</summary>
        <PdfPanel place="settings" settings={settings} onApplyGuide={onApplyGuide} onAddItems={onAddItems} />
      </details>
      <h2 className="section-title" id="my-data">저장된 내 정보</h2>
      <div className="panel">
        <p>과목과 설정은 이 브라우저에만 있어요. 다른 기기로 옮기거나 지우기 전에 파일로 저장해 두세요.</p>
        <BackupPanel data={backupData} onRestore={onRestore} />
        <h3 className="list-title">캐시 지우기</h3>
        <ClearPanel courseCount={backupData.courses.length} onClearGrades={onClearGrades} onClearAll={onClearAll} />
      </div>
    </>
  );
}

export default SettingsPage;
