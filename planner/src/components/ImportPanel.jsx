import { useState } from "react";
import { getAppUrl } from "../lib/bookmarklet";
import { isGeneral } from "../lib/calc";
import { findSameCourse } from "../lib/course";
import { parsePortalData, parsePortalJson } from "../lib/portalImport";
import BookmarkGuide from "./BookmarkGuide";
import ImportPreview from "./ImportPreview";

const appUrl = getAppUrl(window.location);

// 학교 포털 성적 가져오기.
// 성적이 들어오는 길은 두 가지(북마크가 보내 줌, 복사해서 붙여 넣음)이고, 둘 다 미리보기를 거침.
// "넣기"를 누르기 전에는 원래 과목 목록이 안 바뀜
function ImportPanel({ courses, majorType, received, onApply, onDone }) {
  // 읽은 결과(parsePortalData가 돌려주는 모양)에 화면에서 쓸 것을 더함
  const prepare = (result) => ({
    ...result,
    courses: result.courses.map((course) => {
      // 이미 있는 과목이면 전에 골라 둔 영역을 그대로 씀
      const old = findSameCourse(courses, course);
      const known = old?.area ? { ...course, area: old.area, geArea: old.geArea } : course;
      // 영역을 직접 골라야 하는 과목인지. 고르는 동안 줄이 위아래로 움직이지 않게 처음 값을 기억해 둠
      return { ...known, needsPick: !known.area || (isGeneral(known) && !known.geArea) };
    }),
  });

  const [result, setResult] = useState(() => (received ? prepare(parsePortalData(received)) : null));
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  // 처음 쓰는 사람에게는 펼쳐서 보여 줌. 펼침 여부는 처음에만 정하고 그 뒤로는 사용자가 정함
  const [startOpen] = useState(received !== undefined || courses.length === 0);
  const disconnected = received === null;

  const handleRead = () => {
    setMessage("");
    setResult(prepare(parsePortalJson(text)));
  };

  const finish = (nextMessage) => {
    setResult(null);
    setText("");
    setMessage(nextMessage);
    onDone();
  };

  const handleApply = (picked) => {
    onApply(picked);
    finish(`${picked.length}과목을 넣었어요.`);
  };

  if (result?.courses.length > 0) {
    return (
      <ImportPreview
        result={result}
        majorType={majorType}
        onApply={handleApply}
        onCancel={() => finish("가져오기를 취소했어요. 바뀐 것은 없어요.")}
      />
    );
  }

  return (
    <>
      {message && <p className="notice" role="status">{message}</p>}
      <details className="import" open={startOpen}>
        <summary>전체 학기 성적 한 번에 가져오기 (PC)</summary>
        <BookmarkGuide appUrl={appUrl} />
        {disconnected && (
          <p className="error" role="alert">
            포털 탭과 연결되지 않았어요. 포털 화면의 상자에서 &ldquo;복사하기&rdquo;를 누르고 아래에 붙여 넣어 주세요.
          </p>
        )}
        <details open={!appUrl || disconnected || Boolean(result?.error)}>
          <summary>복사한 성적 붙여 넣기</summary>
          <textarea
            aria-label="복사한 성적"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="button" className="main-btn" onClick={handleRead}>읽기</button>
          {result?.error && <p className="error" role="alert">{result.error}</p>}
          <p className="hint">
            북마크를 못 쓰면 포털 성적조회 화면에서 F12의 Network 탭을 켜고, 학기를 고를 때 나오는
            findGradeMastrDtlsStuList.do의 Response를 학기마다 복사해 넣어도 돼요.
          </p>
        </details>
      </details>
    </>
  );
}

export default ImportPanel;
