import { getCurriculumPage } from "../data/curriculumPages";
import { findCurriculum } from "../data/presets";
import { makeItem } from "../lib/curriculum";
import CurriculumForm from "./CurriculumForm";
import CurriculumImport from "./CurriculumImport";
import CurriculumPaste from "./CurriculumPaste";
import MethodTabs from "./MethodTabs";
import PasteGuide from "./PasteGuide";
import PdfPanel from "./PdfPanel";
import SchoolLink from "./SchoolLink";

// 교과과정표에 과목 넣기. 위에는 내 학과(앱에 든 과목표, 학과 페이지), 아래에는 넣는 방법 네 가지.
// received = 북마크가 보낸 것(연결이 끊겼으면 null, 없으면 undefined)
function CurriculumAdd({
  settings, sections, received, loadingMajors = [], onAutoFetch, onAddTable, onAddOne, onApplyGuide, onImportDone,
}) {
  // 북마크로 표가 도착했으면 다른 방법은 치우고 확인할 것만 보여 줌
  if (received) {
    return <CurriculumImport settings={settings} received={received} onAdd={onAddTable} onDone={onImportDone} />;
  }

  const methods = [
    {
      id: "paste",
      name: "붙여 넣기",
      content: (
        <>
          <PasteGuide>
            <li>
              {settings.guide
                ? `위의 “학과 페이지 열기”로 교과과정표를 열고, 연도를 고르는 칸이 있으면 ${settings.guide.year}년으로 바꾸고 “검색”을 눌러요.`
                : "학과 홈페이지에서 내 입학 연도의 교과과정표를 열어요."}
            </li>
          </PasteGuide>
          <CurriculumPaste settings={settings} onAdd={onAddTable} />
        </>
      ),
    },
    { id: "school", name: "북마크 (PC)", content: <CurriculumImport settings={settings} onAdd={onAddTable} onDone={onImportDone} /> },
    {
      id: "pdf",
      name: "PDF",
      content: <PdfPanel place="curriculum" settings={settings} onApplyGuide={onApplyGuide} onAddItems={onAddTable} />,
    },
    { id: "form", name: "직접 입력", content: <CurriculumForm onAdd={onAddOne} /> },
  ];

  return (
    <>
      {sections.length > 0 && (
        <ul className="sim-list">
          {sections.map(({ area, name, items }) => {
            const ready = items.length === 0 ? findCurriculum(name, settings.guide.year) : null; // 앱에 들어 있는 표
            const page = getCurriculumPage(name);
            const isLoading = loadingMajors.includes(name);
            return (
              <li key={area}>
                <div>
                  <strong>{area}: {name}</strong>
                  <span>
                    {items.length > 0 && `${items.length}과목이 들어 있어요.`}
                    {items.length === 0 &&
                      (isLoading
                        ? "학교 홈페이지에서 교과과정표를 자동으로 가져오고 있어요..."
                        : ready
                          ? ready.note
                          : page
                            ? "자동으로 가져오거나 아래 방법으로 넣을 수 있어요."
                            : "이 학과는 홈페이지 주소가 등록돼 있지 않아서 아래 방법으로 넣어 주세요.")}
                  </span>
                </div>
                <div className="button-row">
                  {ready && (
                    <button
                      type="button"
                      className="main-btn"
                      onClick={() =>
                        onAddTable(
                          ready.items.map((raw) => makeItem(raw, area === "복수전공")),
                          `${name}의 ${ready.items.length}과목을 넣었어요.`,
                        )
                      }
                    >
                      {ready.label} 넣기
                    </button>
                  )}
                  {!ready && page && onAutoFetch && (
                    <button
                      type="button"
                      className="main-btn"
                      disabled={isLoading}
                      onClick={() => onAutoFetch(area, name)}
                    >
                      {isLoading ? "가져오는 중..." : "자동 가져오기"}
                    </button>
                  )}
                  {page && <SchoolLink className="sub-btn" href={page}>학과 페이지 열기</SchoolLink>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {received === null && (
        <p className="error" role="alert">
          학교 페이지와 연결되지 않았어요. 학교 페이지의 상자에서 &ldquo;복사하기&rdquo;를 누르고 아래에 붙여 넣어 주세요.
        </p>
      )}
      <MethodTabs label="과목 넣는 방법" start="paste" methods={methods} />
    </>
  );
}

export default CurriculumAdd;
