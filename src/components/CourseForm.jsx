import { useState, useEffect } from "react";

const gradepoint = {
  "A+": 4.5,
  "A": 4.0,
  "B+": 3.5,
  "B": 3.0,
  "C+": 2.5,
  "C": 2.0,
  "D+": 1.5,
  "D": 1.0,
  "F": 0.0,
};

function CourseForm() {
  const [courses, setCourses] = useState(() => {
    return JSON.parse(localStorage.getItem("courses")) || [];
  });
  const [credit, setCredit] = useState("");
  const [grade, setGrade] = useState("");
  const [name, setName] = useState("");


  useEffect(() => {
  localStorage.setItem("courses", JSON.stringify(courses));
}, [courses]);
    

  const handleAddCourse = () => {
    const cleanGrade = grade.trim().toUpperCase();
    if (!(cleanGrade in gradepoint) && cleanGrade !== "P") {
      alert("유효하지 않은 성적입니다.");
      return;
    }

    if (name && credit && grade) {
      setCourses([...courses, { name, credit, grade: cleanGrade }]);
      setName("");
      setCredit("");
      setGrade("");
    }
  };

const gpaCourses = courses.filter((c) => c.grade !== "P");
const gpaCredits = gpaCourses.reduce((sum, c) => sum + parseFloat(c.credit), 0);

const totalCredits = courses.reduce((sum, c) => sum + parseFloat(c.credit), 0);
const totalGradePoints = gpaCourses.reduce((sum, c) => sum + gradepoint[c.grade] * parseFloat(c.credit), 0);
const gpa = gpaCredits ? (totalGradePoints / gpaCredits).toFixed(2) : 0;

  return (
    <div>
      <h2>수업 추가</h2>
      <div className="course-form">
        <input placeholder="과목명: " value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="학점: " value={credit} onChange={(e) => setCredit(e.target.value)} />
        <input placeholder="성적: " value={grade} onChange={(e) => setGrade(e.target.value)} />
        <button onClick={handleAddCourse}>추가</button>
      </div>

      <table className="course-table">
        <thead>
          <tr>
            <th>과목명</th>
            <th>학점</th>
            <th>성적</th>
            <th>평점</th>
            <th>최종성적</th>
            <th>삭제</th>
          </tr>

        </thead>
        <tbody>
          {courses.map((c, i) => (
            <tr key={i}>
              <td>{c.name}</td>
              <td>{c.credit}</td>
              <td>{c.grade}</td>
              <td>{c.grade === "P" ? "-" : gradepoint[c.grade]}</td>
              <td>{c.grade === "P" ? "-" : gradepoint[c.grade] * c.credit}</td>
              <td><button onClick={() => setCourses(courses.filter((_, index) => index !== i))}>삭제</button></td>
              {/* 삭제 버튼 클릭 시 해당 과목 삭제 */}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="gpa">
        <h2>총 학점: {totalCredits}</h2>
        <h2>총 평점: {totalGradePoints}</h2>
        <h2>학점 평균 평점: {gpa}</h2>
      </div>
    </div>
  );
  }
export default CourseForm;
