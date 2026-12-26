import { useState } from "react";
import curriculumSource from "../bookmarklet/curriculum.js?raw";
import { getCurriculumPage } from "../data/curriculumPages";
import { getAppUrl } from "../lib/bookmarklet";
import { getMajors } from "../lib/curriculum";
import { pickItems, readCurriculumPayload } from "../lib/curriculumImport";
import BookmarkSetup from "./BookmarkSetup";
import MajorChoice from "./MajorChoice";

const appUrl = getAppUrl(window.location);

// 학과 홈페이지의 교과과정표를 북마크로 가져오기. received = 북마크가 보낸 것(연결이 끊겼으면 null, 없으면 undefined)
function CurriculumImport({ settings, received, onAdd, onDone }) {
  const [result, setResult] = useState(() => (received ? readCurriculumPayload(received, settings) : null));
  const [picked, setPicked] = useState(() => result?.tables.map((t) => t.problem === "") ?? []);
  const [isDouble, setIsDouble] = useState(result?.area === "복수전공");
  const [message, setMessage] = useState(result?.tables.length === 0 ? "표에서 과목을 읽지 못했어요." : "");
  const pages = getMajors(settings).map((m) => ({ ...m, page: getCurriculumPage(m.name) })).filter((m) => m.page);

  const finish = (text) => {
    setResult(null);
    setMessage(text);
    onDone();
  };

  if (result?.tables.length > 0) {
    const items = pickItems(result.tables.filter((_, i) => picked[i]), isDouble);
    const skipped = result.tables.filter((_, i) => picked[i]).flatMap((t) => t.skipped);
    return (
      <div className="panel">
        <p className="answer">학과 홈페이지에서 표 {result.tables.length}개를 가져왔어요.</p>
        {settings.guide && !result.area && (
          <p className="error" role="alert">설정에서 고른 학과의 페이지가 아니에요. 내 학과의 표가 맞는지 확인해 주세요.</p>
        )}
        {result.tables.map((table, i) => (
          <label key={i} className="check">
            <input
              type="checkbox"
              checked={picked[i]}
              onChange={(e) => setPicked(picked.map((p, k) => (k === i ? e.target.checked : p)))}
            />
            <span>
              {table.year && `${table.year}년 `}{table.title}, {table.items.length}과목
              {table.problem && <span className="error"> {table.problem}</span>}
            </span>
          </label>
        ))}
        {skipped.length > 0 && <p className="hint">읽지 못한 과목: {skipped.join(", ")}</p>}
        {items.length === 0 && (
          <p className="hint">학교 페이지에서 내 입학 연도를 고르고 “검색”을 누른 다음, 북마크를 다시 눌러 주세요.</p>
        )}
        <MajorChoice settings={settings} isDouble={isDouble} onChange={setIsDouble} />
        <button
          type="button"
          className="main-btn"
          disabled={items.length === 0}
          onClick={() => {
            onAdd(items);
            finish(`${items.length}과목을 교과과정표에 넣었어요.`);
          }}
        >
          {items.length}과목 넣기
        </button>{" "}
        <button type="button" className="sub-btn" onClick={() => finish("가져오기를 취소했어요. 바뀐 것은 없어요.")}>취소</button>
      </div>
    );
  }

  return (
    <>
      {message && <p className="notice" role="status">{message}</p>}
      {received === null && (
        <p className="error" role="alert">
          학교 페이지와 연결되지 않았어요. 학교 페이지의 상자에서 “복사하기”를 누르고, 아래 “표 붙여 넣기”에 넣어 주세요.
        </p>
      )}
      <details className="import">
        <summary>학과 홈페이지에서 한 번에 가져오기 (PC)</summary>
        <div className="guide">
          <BookmarkSetup label="교과과정표 가져오기" source={curriculumSource} appUrl={appUrl} />
          <h3>교과과정표를 가져올 때</h3>
          <ol>
            <li>
              {pages.length > 0 ? "내 학과의 교과과정표 페이지를 열어요: " : "학과 홈페이지에서 교과과정표 페이지를 열어요."}
              {pages.map(({ area, page }, i) => (
                <span key={area}>
                  {i > 0 && ", "}
                  <a href={page} target="_blank" rel="noreferrer">{area}</a>
                </span>
              ))}
            </li>
            <li>연도를 고르는 칸이 있으면 내 입학 연도{settings.guide && `(${settings.guide.year}년)`}로 바꾸고 “검색”을 눌러요.</li>
            <li>북마크바의 “교과과정표 가져오기”를 눌러요.</li>
            <li>{appUrl ? "학점계산기가 새 탭으로 열리면 표를 확인하고 넣어요." : "화면에 뜬 상자에서 “복사하기”를 누르고, 아래 “표 붙여 넣기”에 넣어요."}</li>
          </ol>
          <p className="hint">
            직접 연 화면의 표만 읽고, 다른 페이지는 부르지 않아요. 표마다 연도를 따로 검색해야 하면 한 표씩 여러 번 가져와도 돼요.
          </p>
        </div>
      </details>
    </>
  );
}

export default CurriculumImport;
