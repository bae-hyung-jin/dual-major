import { useState } from "react";
import { APP_GUIDE } from "../data/guide";
import { getGuideLabel } from "../lib/guide";
import { getNextStep } from "../lib/pages";
import RequirementPicker from "./RequirementPicker";

const APP_LABEL = `${getGuideLabel(APP_GUIDE.semester)} 학교 안내서`;

// 입학 연도와 학과만 고르면 졸업 요건을 채움. PDF가 없어도 되게 안내서 내용이 앱에 들어 있음
function DepartmentPanel({ settings, courseCount, onApplyGuide, onMove }) {
  const { guide } = settings;
  const isOld = guide !== null && guide.semester < APP_GUIDE.semester;
  // 단수전공으로 채웠다가 복수전공으로 바꾸면 두 번째 학과를 골라야 함
  const needsSecond = guide !== null && settings.majorType === "double" && !guide.second;
  const [isChanging, setIsChanging] = useState(false);

  const intro = isOld
    ? `${APP_LABEL}로 다시 확인해 주세요.`
    : needsSecond
      ? "복수전공 학과도 골라 주세요."
      : "입학 연도와 학과를 고르면 졸업에 필요한 학점이 채워져요.";

  if (!guide || isOld || needsSecond || isChanging) {
    return (
      <RequirementPicker
        guide={APP_GUIDE}
        from="app"
        intro={intro}
        settings={settings}
        onApply={(next) => {
          onApplyGuide(next);
          setIsChanging(false);
        }}
        onCancel={isChanging ? () => setIsChanging(false) : null}
      />
    );
  }

  const next = getNextStep("settings", true, courseCount);

  return (
    <div className="panel">
      <p className="answer">{guide.year}년 입학, {guide.major}</p>
      {settings.majorType === "double" && guide.second && <p>복수전공: {guide.second}</p>}
      <p className="hint">{getGuideLabel(guide.semester)} 학교 안내서 기준이에요.</p>
      <div className="button-row">
        <button type="button" className="main-btn" onClick={() => onMove(next.page)}>{next.label}</button>
        {next.page !== "home" && (
          <button type="button" className="sub-btn" onClick={() => onMove("home")}>필요한 학점 보기</button>
        )}
        <button type="button" className="sub-btn" onClick={() => setIsChanging(true)}>바꾸기</button>
      </div>
    </div>
  );
}

export default DepartmentPanel;
