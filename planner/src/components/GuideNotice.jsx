import { APP_GUIDE } from "../data/guide";
import { getGuideLabel, getGuideToCheck } from "../lib/guide";
import SchoolLink from "./SchoolLink";

// 졸업 요건을 채운 뒤 새 안내서가 나오면, 바뀐 학점이 있는지 다시 확인하라고 알려 줌
function GuideNotice({ settings, setSettings, onMove }) {
  const { guide } = settings;
  const next = getGuideToCheck(guide, APP_GUIDE.semester);
  if (!next) return null;

  return (
    <div className="notice">
      <p>
        <strong>{next.label} 안내서로 졸업 요건을 확인할 때예요.</strong>
      </p>
      <p>
        지금 졸업 요건은 {getGuideLabel(guide.semester)} 안내서 기준이에요.{" "}
        {next.inApp ? "바뀐 학점이 있는지 바로 보여 줘요." : "새 안내서를 받아서 넣으면 바뀐 학점이 있는지 보여 줘요."}
      </p>
      <div className="button-row">
        {!next.inApp && <SchoolLink className="sub-btn" href={next.url}>안내서 받기</SchoolLink>}
        {onMove && (
          <button type="button" className="sub-btn" onClick={() => onMove("settings")}>
            {next.inApp ? "확인하러 가기" : "PDF 넣으러 가기"}
          </button>
        )}
        <button
          type="button"
          className="sub-btn"
          onClick={() => setSettings({ ...settings, guide: { ...guide, semester: next.semester } })}
        >
          이번 학기는 넘어가기
        </button>
      </div>
    </div>
  );
}

export default GuideNotice;
