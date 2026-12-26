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

// 설정: 단수·복수전공, 내 학과, 필요 학점, 데이터 파일. 바꾸는 즉시 저장되고 다른 화면에 반영됨
function SettingsPage({
  settings, setSettings, backupData, onRestore, onClearGrades, onClearAll, onApplyGuide, onAddItems, onMove,
  backTo, onBack,
}) {
  return (
    <>
      <button type="button" className="sub-btn" onClick={onBack}>← {getPageLabel(backTo)} 화면으로 돌아가기</button>
      <h2 className="section-title">전공 유형</h2>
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
      <h2 className="section-title">내 학과</h2>
      <DepartmentPanel
        settings={settings}
        courseCount={backupData.courses.length}
        onApplyGuide={onApplyGuide}
        onMove={onMove}
      />
      <details className="import">
        <summary>필요 학점 직접 고치기</summary>
        <SettingsForm settings={settings} setSettings={setSettings} />
      </details>
      <details className="import">
        <summary>더 새로운 학교 안내서 PDF가 있을 때</summary>
        <PdfPanel settings={settings} onApplyGuide={onApplyGuide} onAddItems={onAddItems} />
      </details>
      <h2 className="section-title">데이터 파일</h2>
      <BackupPanel data={backupData} onRestore={onRestore} />
      <h2 className="section-title">캐시 지우기 (저장된 정보)</h2>
      <ClearPanel courseCount={backupData.courses.length} onClearGrades={onClearGrades} onClearAll={onClearAll} />
    </>
  );
}

export default SettingsPage;
