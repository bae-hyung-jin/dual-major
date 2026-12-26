import { useState } from "react";
import { groupBySemester } from "../lib/calc";
import { findOldRetakes, mergeCourses } from "../lib/course";
import { fillGeAreas } from "../lib/general";
import { getNowSemester } from "../lib/nowSemester";
import { getNextStep } from "../lib/pages";
import AddBox from "./AddBox";
import AreaFix from "./AreaFix";
import CourseForm from "./CourseForm";
import GpaSummary from "./GpaSummary";
import ImportPanel from "./ImportPanel";
import SemesterTable from "./SemesterTable";

const EMPTY_COURSE = { ...getNowSemester(), name: "", credit: "", grade: "", area: "주전공", geArea: "" };

// 성적: 넣는 방법은 "성적 넣기" 상자 하나에 모여 있고, 그 아래에 합계와 학기별 성적이 나옴
function GradesPage({
  courses, setCourses, settings, majorType, hasGuide, generalList, received, receiveCount, onReceive, onImportDone, view, setView, onMove,
}) {
  const [isOpen, setIsOpen] = useState(courses.length === 0);
  const [message, setMessage] = useState(""); // 방금 가져온 결과
  const [deleted, setDeleted] = useState(null); // 방금 지운 과목. { course, index }
  const oldRetakes = findOldRetakes(courses);
  const next = getNextStep("grades", hasGuide, courses.length);
  // 과목이 없거나 북마크로 성적이 도착했으면 접을 수 없게 펼쳐 둠
  const mustOpen = courses.length === 0 || received !== undefined;

  const updateCourse = (course) => setCourses(courses.map((c) => (c.id === course.id ? course : c)));

  const deleteCourse = (id) => {
    const index = courses.findIndex((c) => c.id === id);
    setDeleted({ course: courses[index], index });
    setCourses(courses.filter((c) => c.id !== id));
  };

  const undoDelete = () => {
    // 원래 있던 자리(index)에 다시 끼워 넣음
    setCourses([...courses.slice(0, deleted.index), deleted.course, ...courses.slice(deleted.index)]);
    setDeleted(null);
  };

  const markRetaken = () => {
    const ids = new Set(oldRetakes.map((c) => c.id));
    setCourses(courses.map((c) => (ids.has(c.id) ? { ...c, grade: "R" } : c)));
  };

  return (
    <>
      {(message || next) && (
        <div className="notice undo plain" role="status">
          <span>{message || `${courses.length}과목이 들어 있어요.`}</span>
          {next && <button type="button" className="main-btn" onClick={() => onMove(next.page)}>{next.label}</button>}
        </div>
      )}

      <AddBox
        title="성적 넣기"
        moreTitle="성적 더 넣기"
        isOpen={isOpen || mustOpen}
        onToggle={mustOpen ? null : () => setIsOpen(!isOpen)}
      >
        <ImportPanel
          // 성적이 도착하면 key가 바뀌어서, 받은 성적으로 처음부터 다시 그려짐
          key={receiveCount}
          courses={courses}
          settings={settings}
          majorType={majorType}
          received={received}
          onReceive={onReceive}
          onApply={(incoming) => {
            setCourses(fillGeAreas(mergeCourses(courses, incoming), generalList));
            setIsOpen(false); // 다 넣었으니 접어서 결과가 바로 보이게
            window.scrollTo(0, 0); // 긴 미리보기 끝에서 눌러도 맨 위의 "다음" 버튼이 보이게
          }}
          onDone={(text) => {
            setMessage(text);
            onImportDone();
          }}
        >
          <CourseForm
            initial={EMPTY_COURSE}
            submitLabel="추가"
            majorType={majorType}
            onSubmit={(course) => {
              setCourses([...courses, course]);
              setMessage("");
              setIsOpen(true); // 이어서 넣을 수 있게 펼쳐 둠
            }}
          />
        </ImportPanel>
      </AddBox>

      {deleted && (
        <div className="notice undo" role="status">
          <span>{deleted.course.name} 과목을 지웠어요.</span>
          <button type="button" className="sub-btn" onClick={undoDelete}>되돌리기</button>
        </div>
      )}
      {oldRetakes.length > 0 && (
        <div className="notice">
          <p>
            재수강한 과목의 예전 성적이 평점에 같이 들어가 있어요: {oldRetakes.map((c) => `${c.name} ${c.grade}`).join(", ")}.
            학교에서는 예전 성적을 R로 바꾸고 평점에서 빼요.
          </p>
          <button type="button" className="sub-btn" onClick={markRetaken}>예전 성적을 R로 바꾸기</button>
        </div>
      )}

      <AreaFix courses={courses} settings={settings} onUpdate={updateCourse} />

      {courses.length > 0 && (
        <>
          <GpaSummary courses={courses} />
          <div id="list">
            {groupBySemester(courses).map((group) => (
              <SemesterTable
                key={group.key}
                semesterKey={group.key}
                label={group.label}
                courses={group.courses}
                majorType={majorType}
                view={view}
                setView={setView}
                onUpdate={updateCourse}
                onDelete={deleteCourse}
              />
            ))}
          </div>
          <p className="hint">
            P는 이수 학점에만, F는 평균 평점에만 들어가요. N(불합격), R(재수강 전 성적), W(수강 취소), I와 성적 미정은 둘 다
            빠져요.
          </p>
        </>
      )}
    </>
  );
}

export default GradesPage;
