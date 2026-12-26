import { Fragment, useEffect, useState } from "react";
import Nav from "./components/Nav";
import ClearFooter from "./components/ClearFooter";
import GuideNotice from "./components/GuideNotice";
import HomePage from "./components/HomePage";
import GradesPage from "./components/GradesPage";
import RequirementsPage from "./components/RequirementsPage";
import SettingsPage from "./components/SettingsPage";
import SimulatorPage from "./components/SimulatorPage";
import CurriculumPage from "./components/CurriculumPage";
import { listenForBookmark } from "./lib/bookmarklet";
import { mergeItems, tagMajor } from "./lib/curriculum";
import { fillGeAreas } from "./lib/general";
import { canSave, getEmptyData, load, onOtherTabSave, save } from "./lib/storage";
import { usePage } from "./lib/usePage";
import "./App.css";

// useState와 똑같이 쓰는데, 값이 바뀔 때마다 브라우저에 저장까지 해 주는 훅
function useSavedState(name) {
  const [value, setValue] = useState(() => load(name));

  useEffect(() => {
    save(name, value);
  }, [name, value]);

  // 다른 탭에서 바꾸면 이 탭도 따라 바꿈. 안 그러면 나중에 이 탭이 옛날 내용으로 덮어씀
  useEffect(() => onOtherTabSave(name, setValue), [name]);

  return [value, setValue];
}

function App() {
  // 여러 화면이 같이 쓰는 값이라 맨 위(App)에서 갖고 있고, 아래로 내려 줌
  const [courses, setCourses] = useSavedState("courses");
  const [settings, setSettings] = useSavedState("settings");
  const [sim, setSim] = useSavedState("sim");
  const [curriculum, setCurriculum] = useSavedState("curriculum");
  const { page, from, move, back } = usePage();
  const [storageOk] = useState(canSave);
  // 북마크가 보낸 것: { grades: 성적, curriculum: 교과과정표 }. 연결에 실패하면 null, 받은 게 없으면 undefined
  const [received, setReceived] = useState({});
  const [receiveCount, setReceiveCount] = useState(0);

  useEffect(
    () =>
      listenForBookmark(window, (kind, payload) => {
        setReceived({ [kind]: payload });
        setReceiveCount((count) => count + 1);
        move(kind); // 화면 이름(grades, curriculum)과 같음
      }),
    [move],
  );

  // 안내서로 졸업 요건을 맞출 때 교양 과목의 대영역도 같이 채움
  const applyGuide = (next) => {
    setSettings(next);
    setCourses((list) => fillGeAreas(list, next.guide.general));
  };

  const addCurriculumItems = (incoming) => setCurriculum((items) => mergeItems(items, tagMajor(incoming, settings)));

  // 백업 파일에서 되살리기: 네 가지를 한꺼번에 바꿈
  const restore = (data) => {
    setCourses(data.courses);
    setSettings(data.settings);
    setSim(data.sim);
    setCurriculum(data.curriculum);
  };

  // 저장된 정보 지우기: 처음 상태로 바꾸면 저장소에도 그대로 저장됨
  const [clearCount, setClearCount] = useState(0);
  const clearGrades = () => {
    const empty = getEmptyData();
    setCourses(empty.courses);
    setSim(empty.sim);
    setReceived({});
    setClearCount((count) => count + 1);
  };
  const clearAll = () => {
    restore(getEmptyData());
    setReceived({});
    setClearCount((count) => count + 1);
  };

  return (
    <div className="App">
      <Nav page={page} onMove={move} />
      <main className="page">
        <h1>학점계산기</h1>
        {!storageOk && (
          <p className="notice">이 브라우저에서는 저장이 안 돼요. 창을 닫으면 입력한 내용이 사라져요.</p>
        )}
        {/* 지우면 key가 바뀌어 화면을 새로 그림 → "되돌리기"처럼 화면이 따로 기억하던 것도 사라짐.
            설정은 기억하는 과목이 없고, 새로 그리면 "지웠어요" 안내가 사라져서 그대로 둠 */}
        <Fragment key={page === "settings" ? page : clearCount}>
          {page === "home" && <GuideNotice settings={settings} setSettings={setSettings} onMove={move} />}
          {page === "settings" && <GuideNotice settings={settings} setSettings={setSettings} />}
          {page === "home" && <HomePage courses={courses} settings={settings} onMove={move} />}
          {page === "grades" && (
            <GradesPage
              courses={courses}
              setCourses={setCourses}
              majorType={settings.majorType}
              hasGuide={settings.guide !== null}
              generalList={settings.guide?.general}
              received={received.grades}
              receiveCount={receiveCount}
              onImportDone={() => setReceived({})}
              onMove={move}
            />
          )}
          {page === "requirements" && <RequirementsPage courses={courses} settings={settings} onMove={move} />}
          {page === "simulator" && (
            <SimulatorPage courses={courses} settings={settings} sim={sim} setSim={setSim} />
          )}
          {page === "curriculum" && (
            <CurriculumPage
              courses={courses}
              items={curriculum}
              setItems={setCurriculum}
              onApplyGuide={applyGuide}
              onAddItems={addCurriculumItems}
              settings={settings}
              received={received.curriculum}
              receiveCount={receiveCount}
              onImportDone={() => setReceived({})}
              onMove={move}
            />
          )}
          {page === "settings" && (
            <SettingsPage
              backTo={from}
              onBack={back}
              settings={settings}
              setSettings={setSettings}
              backupData={{ courses, settings, sim, curriculum }}
              onRestore={restore}
              onClearGrades={clearGrades}
              onClearAll={clearAll}
              onApplyGuide={applyGuide}
              onAddItems={addCurriculumItems}
              onMove={move}
            />
          )}
        </Fragment>
        {page !== "settings" && (
          <ClearFooter courseCount={courses.length} onClearGrades={clearGrades} onClearAll={clearAll} />
        )}
      </main>
    </div>
  );
}

export default App;
