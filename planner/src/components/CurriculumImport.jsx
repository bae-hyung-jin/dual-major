import { useState } from "react";
import { BOOKMARK_NAME, getAppUrl } from "../lib/bookmarklet";
import { pickItems, readCurriculumPayload } from "../lib/curriculumImport";
import BookmarkSetup from "./BookmarkSetup";
import ContactHelp from "./ContactHelp";
import MajorChoice from "./MajorChoice";

const appUrl = getAppUrl(window.location);

// 학과 홈페이지의 교과과정표를 북마크로 가져오기. received = 북마크나 붙여 넣기로 가져온 것(연결이 끊겼으면 null, 없으면 undefined)
function CurriculumImport({ settings, received, onAdd, onDone }) {
  const [result, setResult] = useState(() => (received ? readCurriculumPayload(received, settings) : null));
  const [picked, setPicked] = useState(() => result?.tables.map((t) => t.problem === "") ?? []);
  const [isDouble, setIsDouble] = useState(result?.area === "복수전공");
  const isEmpty = result?.tables.length === 0;

  const finish = (message) => {
    setResult(null);
    onDone(message);
  };

  if (result?.tables.length > 0) {
    const items = pickItems(result.tables.filter((_, i) => picked[i]), isDouble);
    const skipped = result.tables.filter((_, i) => picked[i]).flatMap((t) => t.skipped);
    return (
      <div>
        <p className="answer">학과 홈페이지에서 표 {result.tables.length}개를 가져왔어요.</p>
        {settings.guide && !result.area && (
          <p className="error" role="alert">{received.isPasted ? "어느 학과의 표인지 알 수 없어요. " : "설정에서 고른 학과의 페이지가 아니에요. "}내 학과의 표가 맞는지 확인해 주세요.</p>
        )}
        {settings.guide && received.isPasted && result.tables.some((table) => !table.year) && (
          <p className="hint">붙여 넣은 표에는 연도가 없어요. {settings.guide.year}년 입학자의 표가 맞는지 확인해 주세요.</p>
        )}
        {result.tables.map((table, i) => (
          <label key={i} className="check">
            <input
              type="checkbox"
              checked={picked[i]}
              disabled={table.isOtherYear}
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
            onAdd(items, `${items.length}과목을 넣었어요.`);
            finish();
          }}
        >
          {items.length}과목 넣기
        </button>{" "}
        <button type="button" className="sub-btn" onClick={() => finish("가져오기를 취소했어요. 바뀐 것은 없어요.")}>취소</button>
      </div>
    );
  }

  return (
    <div className="guide">
      {isEmpty && <p className="error" role="alert">표에서 과목을 읽지 못했어요.</p>}
      {isEmpty && <ContactHelp place="교과과정표" problem="북마크로 가져온 표에서 과목을 읽지 못했어요." />}
      <BookmarkSetup appUrl={appUrl} />
      <h3>교과과정표를 가져올 때</h3>
      <ol>
        <li>
          {settings.guide ? "위의 “학과 페이지 열기”로 내 학과의 교과과정표를 열어요." : "학과 홈페이지에서 교과과정표 페이지를 열어요."}
        </li>
        <li>연도를 고르는 칸이 있으면 내 입학 연도{settings.guide && `(${settings.guide.year}년)`}로 바꾸고 “검색”을 눌러요.</li>
        <li>북마크바의 “{BOOKMARK_NAME}”를 눌러요.</li>
        <li>{appUrl ? "이 학점계산기 탭으로 돌아오면 표를 확인하고 넣어요." : "화면에 뜬 상자에서 “복사하기”를 누르고, 위의 “붙여 넣기”에 넣어요."}</li>
      </ol>
      <p className="hint">
        직접 연 화면의 표만 읽고, 다른 페이지는 부르지 않아요. 표마다 연도를 따로 검색해야 하면 한 표씩 여러 번 가져와도 돼요.
      </p>
    </div>
  );
}

export default CurriculumImport;
