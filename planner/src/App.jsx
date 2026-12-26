import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Nav from "./components/Nav";
import AdminImport from "./components/AdminImport";
import ClearFooter from "./components/ClearFooter";
import ContactHelp from "./components/ContactHelp";
import GuideNotice from "./components/GuideNotice";
import HomePage from "./components/HomePage";
import GradesPage from "./components/GradesPage";
import SettingsPage from "./components/SettingsPage";
import SimulatorPage from "./components/SimulatorPage";
import StepBar from "./components/StepBar";
import CurriculumPage from "./components/CurriculumPage";
import { getCurriculumPage } from "./data/curriculumPages";
import { extractAutoItems, fetchCurriculumForMajor } from "./lib/autoCurriculum";
import { listenForBookmark } from "./lib/bookmarklet";
import { getCreditsToGraduate } from "./lib/calc";
import { assumePassed } from "./lib/course";
import { getItemStatus, isLeft, isMust, mergeItems, splitByMajor, tagMajor } from "./lib/curriculum";
import { fillGeAreas } from "./lib/general";
import { getPageLabel } from "./lib/pages";
import { listenForPaste } from "./lib/paste";
import { readPaste } from "./lib/pasteImport";
import { addReadyItems, findEmptied } from "./lib/ready";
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
  const [extra, setExtra] = useSavedState("extra"); // 비교과와 CUKI 마일리지
  const [view, setView] = useSavedState("view"); // 접어 둔 목록 같은 보기 설정
  const { page, from, move, back } = usePage();
  const [storageOk] = useState(canSave);
  // 북마크나 붙여 넣기로 가져온 것: { grades: 성적, curriculum: 교과과정표, extra: 비교과 }. 연결에 실패하면 null, 받은 게 없으면 undefined
  const [received, setReceived] = useState({});
  const [receiveCount, setReceiveCount] = useState(0);
  const [pasteError, setPasteError] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminNotice, setAdminNotice] = useState("");
  const [tableProblem, setTableProblem] = useState(""); // 교과과정표를 자동으로 못 가져왔을 때, 문의에 적을 글
  const [loadingMajors, setLoadingMajors] = useState([]);
  const triedMajors = useRef(new Set());

  // 비교과는 메인에 있고, 나머지는 화면 이름과 같음
  const moveToImport = useCallback((kind) => move(kind === "extra" ? "home" : kind), [move]);

  // items = { 종류: 내용 }. 여러 가지면 첫째 것부터 확인함
  const receive = useCallback(
    (items, warning = "") => {
      setReceived(items);
      setReceiveCount((count) => count + 1);
      setPasteError(false);
      setAdminOpen(false);
      setAdminNotice(warning);
      setTableProblem("");
      moveToImport(Object.keys(items)[0]);
    },
    [moveToImport],
  );

  // 하나를 확인하고 나면, 같이 가져온 것이 더 있을 때 그 화면으로 이어서 감
  const finishImport = (kind) => {
    const { [kind]: _done, ...rest } = received;
    setReceived(rest);
    const [next] = Object.keys(rest);
    if (next) moveToImport(next);
  };

  useEffect(() => listenForBookmark(window, (kind, payload) => receive({ [kind]: payload })), [receive]);

  // 학교 화면을 통째로 복사해 와서 아무 데서나 붙여 넣으면, 무엇인지 알아보고 맞는 화면으로 감
  useEffect(
    () =>
      listenForPaste(({ text, html }) => {
        const found = readPaste(text, html ? new DOMParser().parseFromString(html, "text/html") : null);
        if (found) {
          receive(found);
        } else {
          setPasteError(true);
          window.scrollTo(0, 0);
        }
      }),
    [receive],
  );

  // 안내서로 졸업 요건을 맞출 때 교양 과목의 대영역도 같이 채움
  const applyGuide = (next) => {
    setSettings(next);
    setCourses((list) => fillGeAreas(list, next.guide.general));
  };

  // 화면에 보이는 교과과정표: 저장된 과목에, 앱에 표가 있는 학과는 그 표까지
  const { emptied } = view;
  const shownCurriculum = useMemo(() => addReadyItems(curriculum, settings, emptied), [curriculum, settings, emptied]);

  // 학과 홈페이지(/api/curriculum)에서 그 전공·입학 연도의 교과과정표를 자동으로 읽어 옴
  const loadMajorCurriculum = useCallback(
    async (area, majorName, year, manual = false) => {
      if (manual && emptied.includes(majorName)) {
        setView((prev) => ({ ...prev, emptied: prev.emptied.filter((name) => name !== majorName) }));
      }
      if (manual) setTableProblem("");
      setLoadingMajors((list) => (list.includes(majorName) ? list : [...list, majorName]));
      try {
        const { payload, error } = await fetchCurriculumForMajor(majorName, year);
        if (!payload) {
          if (manual) {
            setTableProblem(error === "noTable" ? "교과과정표를 찾지 못했어요." : "교과과정표를 자동으로 가져오지 못했어요.");
            setAdminNotice(
              error === "noTable"
                ? `${majorName}의 ${year}년 교과과정표를 학교 홈페이지에서 찾지 못했어요.`
                : `${majorName} 교과과정표를 자동으로 가져오지 못했어요. 학과 페이지 열기나 붙여 넣기를 이용해 주세요.`,
            );
          }
          return;
        }
        const { items: autoItems, needsPick } = extractAutoItems(payload, majorName, year, area === "복수전공");
        if (needsPick) {
          if (manual || page === "curriculum") receive({ curriculum: payload });
          return;
        }
        if (autoItems.length > 0) {
          setCurriculum((prev) => mergeItems(prev, autoItems));
          if (manual) setAdminNotice(`${majorName} (${year}년) 교과과정표 ${autoItems.length}과목을 가져왔어요.`);
        } else if (manual) {
          setTableProblem("교과과정표를 찾지 못했어요.");
          setAdminNotice(`${majorName}의 ${year}년 교과과정표를 찾지 못했어요.`);
        }
      } finally {
        setLoadingMajors((list) => list.filter((name) => name !== majorName));
      }
    },
    [emptied, page, receive, setCurriculum, setView],
  );

  useEffect(() => {
    const year = settings.guide?.year;
    if (!year) return;
    const { sections } = splitByMajor(shownCurriculum, settings);
    for (const section of sections) {
      if (section.items.length > 0 || emptied.includes(section.name) || !getCurriculumPage(section.name)) continue;
      const key = `${section.area}:${section.name}:${year}`;
      if (triedMajors.current.has(key)) continue;
      triedMajors.current.add(key);
      loadMajorCurriculum(section.area, section.name, year, false);
    }
  }, [emptied, loadMajorCurriculum, settings, shownCurriculum]);

  // 한 과목만 더하면 보이던 표에 붙이고, 표를 통째로 넣으면 앱의 표 대신 넣은 표를 씀
  const addCurriculumItems = (incoming) =>
    setCurriculum(mergeItems(incoming.length === 1 ? shownCurriculum : curriculum, tagMajor(incoming, settings)));

  const changeCurriculum = (next) => {
    setCurriculum(next);
    // 과목을 모두 지운 학과는 앱의 표로 다시 채우지 않음
    const names = findEmptied(shownCurriculum, next, settings);
    if (names.length > 0) setView({ ...view, emptied: [...emptied, ...names] });
  };

  // 백업 파일에서 되살리기: 여섯 가지를 한꺼번에 바꿈
  const restore = (data) => {
    setCourses(data.courses);
    setSettings(data.settings);
    setSim(data.sim);
    setCurriculum(data.curriculum);
    setExtra(data.extra);
    setView(data.view);
  };

  // 저장된 정보 지우기: 처음 상태로 바꾸면 저장소에도 그대로 저장됨
  const clearGrades = () => {
    const empty = getEmptyData();
    setCourses(empty.courses);
    setSim(empty.sim);
    setView({ ...empty.view, emptied }); // 접어 둔 학기에 새 성적을 넣으면 안 보이니까 모두 펼침
    setReceived({});
  };
  const clearAll = () => {
    restore(getEmptyData());
    setReceived({});
  };

  // 진행 단계 막대에 보여 줄 것. 복수전공은 두 번째 학과까지 골라야 학과 고르기가 끝남
  const { guide, majorType } = settings;
  const hasMajor = guide !== null && (majorType === "single" || Boolean(guide.second));
  const isFirstVisit = page === "home" && !guide && courses.length === 0;
  const isReady = hasMajor && courses.length > 0;
  const creditsLeft = getCreditsToGraduate(assumePassed(courses), settings).credits;
  const mustLeft = splitByMajor(shownCurriculum, settings)
    .sections.flatMap((section) => section.items)
    .filter((item) => isMust(item) && isLeft({ status: getItemStatus(item, courses) })).length;
  const stepBar = (
    <StepBar
      page={page}
      hasMajor={hasMajor}
      courseCount={courses.length}
      values={{
        major: hasMajor && `${guide.year}년 입학`,
        grades: courses.length > 0 && `${courses.length}과목`,
        left: isReady && (creditsLeft > 0 ? `${creditsLeft}학점 남음` : "다 채웠어요"),
        plan: isReady && mustLeft > 0 && `필수 ${mustLeft}과목`,
      }}
      onMove={move}
    />
  );

  // 누른 버튼이 없어지면 키보드 위치도 사라져서, 화면 제목으로 옮겨 이어서 쓸 수 있게 함
  const titleRef = useRef(null);
  useEffect(() => {
    if (document.activeElement === document.body) titleRef.current?.focus({ preventScroll: true });
  }, [page, hasMajor]);

  return (
    <div className="App">
      <Nav page={page} onMove={move} />
      <main className="page">
        {/* 처음 온 사람에게는 무엇을 하는 앱인지부터, 그다음부터는 진행 단계를 먼저 보여 줌 */}
        {!isFirstVisit && stepBar}
        <h1 ref={titleRef} tabIndex={-1} className={isFirstVisit ? "" : "page-title"}>
          {page === "home" ? "학점계산기" : getPageLabel(page)}
        </h1>
        {isFirstVisit && (
          <>
            <p className="lead">졸업까지 몇 학점 남았는지, 주전공과 복수전공과 교양으로 나눠서 알려 드려요.</p>
            {stepBar}
          </>
        )}
        {!storageOk && (
          <p className="notice">이 브라우저에서는 저장이 안 돼요. 창을 닫으면 입력한 내용이 사라져요.</p>
        )}
        {pasteError && (
          <div className="notice undo wrap" role="alert">
            <span>
              붙여 넣은 내용에서 성적, 비교과, 교과과정표를 찾지 못했어요. 화면이 다 열린 다음 Ctrl + A로 통째로 복사했는지 확인해
              주세요. 그래도 안 되면 북마크로 가져와 주세요.
            </span>
            <button type="button" className="sub-btn" onClick={() => setPasteError(false)}>닫기</button>
            <ContactHelp place={getPageLabel(page)} problem="붙여 넣은 내용을 읽지 못했어요." />
          </div>
        )}
        {adminNotice && (
          <div className="notice undo wrap" role="alert">
            <span>{adminNotice}</span>
            <button type="button" className="sub-btn" onClick={() => setAdminNotice("")}>닫기</button>
            {tableProblem && <ContactHelp place="교과과정표" problem={tableProblem} />}
          </div>
        )}
        {adminOpen && (
          <section className="panel admin-box" aria-label="관리자 가져오기">
            <h2 className="list-title">관리자 성적·비교과 가져오기</h2>
            <AdminImport settings={settings} onReceive={receive} onClose={() => setAdminOpen(false)} />
          </section>
        )}
        {page === "home" && <GuideNotice settings={settings} setSettings={setSettings} onMove={move} />}
        {page === "settings" && <GuideNotice settings={settings} setSettings={setSettings} />}
        {page === "home" && (
          <HomePage
            courses={courses}
            settings={settings}
            hasCurriculum={shownCurriculum.length > 0}
            extra={extra}
            setExtra={setExtra}
            received={received.extra}
            receiveCount={receiveCount}
            onImportDone={() => finishImport("extra")}
            view={view}
            setView={setView}
            onMove={move}
          />
        )}
        {page === "grades" && (
          <GradesPage
            courses={courses}
            setCourses={setCourses}
            settings={settings}
            majorType={settings.majorType}
            generalList={settings.guide?.general}
            received={received.grades}
            receiveCount={receiveCount}
            onReceive={receive}
            onImportDone={() => finishImport("grades")}
            view={view}
            setView={setView}
          />
        )}
        {page === "simulator" && (
          <SimulatorPage courses={courses} settings={settings} sim={sim} setSim={setSim} onMove={move} />
        )}
        {page === "curriculum" && (
          <CurriculumPage
            courses={courses}
            items={shownCurriculum}
            setItems={changeCurriculum}
            onApplyGuide={applyGuide}
            onAddItems={addCurriculumItems}
            settings={settings}
            received={received.curriculum}
            receiveCount={receiveCount}
            onImportDone={() => finishImport("curriculum")}
            loadingMajors={loadingMajors}
            onAutoFetch={(area, name) => loadMajorCurriculum(area, name, settings.guide?.year, true)}
            view={view}
            setView={setView}
            onMove={move}
          />
        )}
        {page === "settings" && (
          <SettingsPage
            backTo={from}
            onBack={back}
            settings={settings}
            setSettings={setSettings}
            backupData={{ courses, settings, sim, curriculum, extra, view }}
            onRestore={restore}
            onClearGrades={clearGrades}
            onClearAll={clearAll}
            onApplyGuide={applyGuide}
            onAddItems={addCurriculumItems}
          />
        )}
        <ClearFooter
          showClear={page !== "settings"}
          onMove={move}
          onAdmin={() => {
            setAdminOpen((open) => {
              if (!open) window.scrollTo(0, 0);
              return !open;
            });
          }}
        />
      </main>
    </div>
  );
}

export default App;
