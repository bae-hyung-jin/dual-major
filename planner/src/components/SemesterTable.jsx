import { useState } from "react";
import { GRADE_POINTS } from "../data/constants";
import { countsForGpa, getEarnedCredits, getGpa, isGeneral } from "../lib/calc";
import { suggestGeArea } from "../lib/course";
import AreaSelect from "./AreaSelect";
import CourseForm from "./CourseForm";
import Fold from "./Fold";
import GeAreaSelect from "./GeAreaSelect";

// 한 학기의 성적표. 학기 이름을 누르면 접힘. data-label은 폰 화면에서 표를 카드로 바꿀 때 칸 이름으로 씀(App.css)
function SemesterTable({ semesterKey, label, courses, majorType, view, setView, onUpdate, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const { average } = getGpa(courses);

  return (
    <Fold
      foldKey={`grades:${semesterKey}`}
      view={view}
      setView={setView}
      title={label}
      side={`${courses.length}과목, ${getEarnedCredits(courses)}학점, 평균 ${average === null ? "-" : average.toFixed(2)}`}
    >
      <table className="course-table">
        <thead>
          <tr>
            <th>과목명</th>
            <th>학점</th>
            <th>성적</th>
            <th>영역</th>
            <th>평점</th>
            <th>최종성적</th>
            <th>관리</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((c) =>
            c.id === editingId ? (
              <tr key={c.id} className="editing">
                <td colSpan={7}>
                  <CourseForm
                    initial={c}
                    submitLabel="저장"
                    majorType={majorType}
                    onCancel={() => setEditingId(null)}
                    onDelete={() => {
                      setEditingId(null); // 지운 것을 되돌렸을 때 고치는 칸이 아니라 원래 줄로 보이게
                      onDelete(c.id);
                    }}
                    onSubmit={(course) => {
                      onUpdate(course);
                      setEditingId(null);
                    }}
                  />
                </td>
              </tr>
            ) : (
              <tr key={c.id}>
                <td className="name">{c.name}</td>
                <td data-label="학점">{c.credit}</td>
                <td data-label="성적">{c.grade || "미정"}</td>
                <td data-label="영역" className="area-cell">
                  {/* 폰에서는 고르는 칸 대신 글자로 보여 주고, 바꿀 때는 "수정"을 누름 */}
                  <span className="area-name">{[c.area || "영역 미정", isGeneral(c) && c.geArea].filter(Boolean).join(", ")}</span>
                  <AreaSelect
                    label={`${c.name} 영역`}
                    value={c.area}
                    majorType={majorType}
                    onChange={(area) => onUpdate({ ...c, area, geArea: suggestGeArea(c.name, area) })}
                  />
                  {isGeneral(c) && (
                    <GeAreaSelect
                      label={`${c.name} 교양 대영역`}
                      value={c.geArea}
                      onChange={(geArea) => onUpdate({ ...c, geArea })}
                    />
                  )}
                </td>
                <td data-label="평점">{countsForGpa(c) ? GRADE_POINTS[c.grade] : "-"}</td>
                <td data-label="최종성적">{countsForGpa(c) ? GRADE_POINTS[c.grade] * c.credit : "-"}</td>
                <td className="actions">
                  <button type="button" className="sub-btn row-btn" aria-label={`${c.name} 수정`} onClick={() => setEditingId(c.id)}>
                    수정
                  </button>
                  <button type="button" className="delete-btn row-btn only-pc" aria-label={`${c.name} 삭제`} onClick={() => onDelete(c.id)}>
                    삭제
                  </button>
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </Fold>
  );
}

export default SemesterTable;
