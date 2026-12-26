import { useState } from "react";
import { getAppUrl, PORTAL_ORIGIN } from "../lib/bookmarklet";
import { isGeneral } from "../lib/calc";
import { findSameCourse } from "../lib/course";
import { isPhone } from "../lib/device";
import { parsePortalData, parsePortalJson } from "../lib/portalImport";
import AdminImport from "./AdminImport";
import BookmarkGuide from "./BookmarkGuide";
import ContactHelp from "./ContactHelp";
import ImportPreview from "./ImportPreview";
import MethodTabs from "./MethodTabs";
import PasteGuide from "./PasteGuide";
import SchoolLink from "./SchoolLink";

const appUrl = getAppUrl(window.location);

// 성적 넣는 방법 세 가지: 북마크가 보내 줌, 복사해서 붙여 넣음, 직접 입력(children).
// 앞의 두 가지는 미리보기를 거치고, "넣기"를 누르기 전에는 원래 과목 목록이 안 바뀜
function ImportPanel({ courses, settings, majorType, received, onReceive, onApply, onDone, children }) {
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
  const disconnected = received === null;

  const finish = (message) => {
    setResult(null);
    setText("");
    onDone(message);
  };

  if (result?.courses.length > 0) {
    return (
      <ImportPreview
        result={result}
        majorType={majorType}
        onApply={(picked) => {
          onApply(picked);
          finish(`${picked.length}과목을 넣었어요.`);
        }}
        onCancel={() => finish("가져오기를 취소했어요. 바뀐 것은 없어요.")}
      />
    );
  }

  const paste = (
    <>
      {disconnected && (
        <p className="error" role="alert">
          포털 탭과 연결되지 않았어요. 포털 화면의 상자에서 &ldquo;복사하기&rdquo;를 누르고 아래에 붙여 넣어 주세요.
        </p>
      )}
      {disconnected && <ContactHelp place="성적" problem="북마크로 가져올 때 포털 탭과 연결되지 않았어요." />}
      <PasteGuide>
        <li><SchoolLink href={PORTAL_ORIGIN}>학교 포털</SchoolLink>에 로그인하고 성적조회 화면(학사서비스 &gt; 성적정보)을 열어요.</li>
      </PasteGuide>
      <p className="hint">한 번에 한 학기만 보이면 학기마다 한 번씩 해요. 잘 안 읽히면 북마크로 가져와 주세요.</p>
      <h3>성적 데이터를 복사했을 때</h3>
      <textarea
        aria-label="복사한 성적"
        rows={4}
        value={text}
        placeholder="포털에서 복사한 성적"
        onChange={(e) => setText(e.target.value)}
      />
      <button type="button" className="main-btn" onClick={() => setResult(prepare(parsePortalJson(text)))}>읽기</button>
      {result?.error && <p className="error" role="alert">{result.error}</p>}
      {result?.error && <ContactHelp place="성적" problem="복사한 성적을 읽지 못했어요." />}
      <p className="hint">
        북마크를 눌렀을 때 나온 상자에서 &ldquo;복사하기&rdquo;를 누르고 여기에 붙여 넣어요. 북마크를 못 쓰면 포털 성적조회
        화면에서 F12의 Network 탭을 켜고, 학기를 고를 때 나오는 findGradeMastrDtlsStuList.do의 Response를 학기마다 복사해
        넣어도 돼요.
      </p>
    </>
  );

  const start = disconnected || result?.error ? "paste" : isPhone() ? "form" : "portal";

  return (
    <MethodTabs
      label="성적 넣는 방법"
      start={start}
      methods={[
        { id: "portal", name: "북마크 (PC)", content: <BookmarkGuide appUrl={appUrl} /> },
        { id: "paste", name: "붙여 넣기", content: paste },
        { id: "form", name: "직접 입력", content: children },
        ...(onReceive ? [{ id: "admin", name: "관리자", content: <AdminImport settings={settings} onReceive={onReceive} /> }] : []),
      ]}
    />
  );
}

export default ImportPanel;
