import { useState } from "react";
import { getSemesterLabel, isGeneral } from "../lib/calc";
import { suggestGeArea } from "../lib/course";
import AreaSelect from "./AreaSelect";
import GeAreaSelect from "./GeAreaSelect";
import SemesterSelect from "./SemesterSelect";

// 가져온 과목을 넣기 전에 확인하는 화면. 영역을 골라야 하는 과목만 위로 빼서 보여 줌
function ImportPreview({ result, majorType, onApply, onCancel }) {
  const [courses, setCourses] = useState(result.courses);
  const [semester, setSemester] = useState({ year: "", term: "" }); // 응답에 학기가 없을 때 쓸 학기

  const change = (id, part) => setCourses(courses.map((c) => (c.id === id ? { ...c, ...part } : c)));

  const handleApply = () =>
    onApply(
      // needsPick은 이 화면에서만 쓰는 표시라 빼고 넘김
      courses.map(({ needsPick: _needsPick, ...c }) => (c.year ? c : { ...c, ...semester })),
    );

  const toPick = courses.filter((c) => c.needsPick);
  const ready = courses.filter((c) => !c.needsPick);
  const { skipped, failed, creditGap } = result;

  const renderList = (list) => (
    <ul className="preview">
      {list.map((c) => (
        <li key={c.id}>
          <div>
            <strong>{c.name}</strong>
            <span>
              {getSemesterLabel(c.year, c.term)}, {c.credit}학점, {c.grade || "성적 미정"}
            </span>
          </div>
          <div className="area-cell">
            <AreaSelect
              label={`${c.name} 영역`}
              value={c.area}
              majorType={majorType}
              onChange={(area) => change(c.id, { area, geArea: suggestGeArea(c.name, area) })}
            />
            {isGeneral(c) && (
              <GeAreaSelect
                label={`${c.name} 교양 대영역`}
                value={c.geArea}
                onChange={(geArea) => change(c.id, { geArea })}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="panel">
      <p className="answer">포털에서 {courses.length}과목을 가져왔어요.</p>
      {failed.length > 0 && (
        <p className="error">읽지 못한 학기가 있어요: {failed.join(", ")}. 넣은 뒤에 북마크를 다시 누르면 빠진 학기만 더해져요.</p>
      )}
      {skipped.length > 0 && <p className="error">학점이나 성적을 읽지 못해 뺀 과목: {skipped.join(", ")}</p>}
      {/* 재수강 과목은 학교가 다르게 셀 수 있어서 막지 않고 알려 주기만 함 */}
      {creditGap !== 0 && (
        <p className="hint warn">
          학교가 센 취득학점보다 {Math.abs(creditGap)}학점 {creditGap > 0 ? "적어요" : "많아요"}. 포털과 비교해 주세요.
        </p>
      )}

      {courses.some((c) => !c.year) && (
        <div className="course-form">
          <span>학기 정보가 없는 과목의 학기</span>
          <SemesterSelect year={semester.year} term={semester.term} onChange={setSemester} />
        </div>
      )}

      {toPick.length > 0 && (
        <>
          <p>아래 {toPick.length}과목은 영역을 골라 주세요. 나중에 골라도 돼요.</p>
          {renderList(toPick)}
        </>
      )}
      {ready.length > 0 && (
        <details className="import">
          <summary>영역이 정해진 {ready.length}과목 보기</summary>
          {renderList(ready)}
        </details>
      )}
      <div className="button-row">
        <button type="button" className="main-btn" onClick={handleApply}>{courses.length}과목 넣기</button>
        <button type="button" className="sub-btn" onClick={onCancel}>취소</button>
      </div>
    </div>
  );
}

export default ImportPreview;
