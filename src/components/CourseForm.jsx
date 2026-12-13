import { useState } from "react";

function CourseForm() {
  const [courses, setCourses] = useState([]);
  const[credit, setCredit] = useState("");
  const[grade, setGrade] = useState("");
  const[name, setName] = useState("");

const handleAddCourse = () => {
  if (name && credit && grade) {
    setCourses([...courses, { name, credit, grade }]);
    setName("");
    setCredit("");
    setGrade("");
  }
}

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
          </tr>
        </thead>
        <tbody>
          {courses.map((c, i) => (
            <tr key={i}>
              <td>{c.name}</td>
              <td>{c.credit}</td>
              <td>{c.grade}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CourseForm;
