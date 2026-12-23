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

// 영역별 졸업 필요 학점 (교양필수·교양선택은 "교양" 하나로 합쳐서 셈)
const required = { 주전공: 36, 복수전공: 36, 교양: 40 };

function CourseForm() {
  const [courses, setCourses] = useState(() => {
    return JSON.parse(localStorage.getItem("courses")) || [];
  });
  const [credit, setCredit] = useState("");
  const [grade, setGrade] = useState("");
  const [name, setName] = useState("");
  const [area, setArea] = useState("주전공"); // 수정: 초기값 "" → "주전공" (select 화면값과 실제 값 일치)


  useEffect(() => {
  localStorage.setItem("courses", JSON.stringify(courses));
}, [courses]);
    

  const handleAddCourse = () => {
    const cleanGrade = grade.trim().toUpperCase();
    if (!(cleanGrade in gradepoint) && cleanGrade !== "P") {
      alert("유효하지 않은 성적입니다.");
      return;
    }

    // 수정: 학점 숫자 검사 추가. Number("abc")는 NaN이고 NaN > 0은 false라서 여기서 막힘
    // (0이나 음수도 같이 막힘. 이 검사가 없으면 합계가 NaN이 됨)
    if (!(Number(credit) > 0)) {
      alert("학점은 숫자로 입력해 주세요.");
      return;
    }

    // 수정: if문 밖에 있던 중복 setCourses 삭제 (빈 과목·중복 추가 방지)
    if (name && credit && grade) {
      setCourses([...courses, { name, credit, grade: cleanGrade, area }]);
      setName("");
      setCredit("");
      setGrade("");
      setArea("주전공"); // 수정: 리셋값도 "주전공"으로
    }
  };

const gpaCourses = courses.filter((c) => c.grade !== "P");
const gpaCredits = gpaCourses.reduce((sum, c) => sum + parseFloat(c.credit), 0);

// 수정: F 과목은 빼고 더함. F는 평균 평점(gpaCourses)에는 들어가지만 졸업(이수) 학점에는 안 들어감
const totalCredits = courses.filter((c) => c.grade !== "F").reduce((sum, c) => sum + parseFloat(c.credit), 0);
const totalGradePoints = gpaCourses.reduce((sum, c) => sum + gradepoint[c.grade] * parseFloat(c.credit), 0);
const gpa = gpaCredits ? (totalGradePoints / gpaCredits).toFixed(2) : 0;

// 영역 이름으로 시작하는 과목들의 학점 합계
// startsWith("교양") → "교양필수"와 "교양선택"이 둘 다 잡혀서 합쳐짐
// c.area?. → 영역 없이 저장된 예전 과목(area가 undefined)에서도 에러가 안 남
const getAreaCredits = (name) =>
  courses
    .filter((c) => c.area?.startsWith(name))
    .filter((c) => c.grade !== "F") // 수정: F 과목은 영역 이수 학점에서도 뺌
    .reduce((sum, c) => sum + parseFloat(c.credit), 0);

  return (
    <div>
      <h2 className="section-title">수업 추가</h2>
      <div className="course-form">
        <input placeholder="과목명: " value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="학점: " value={credit} onChange={(e) => setCredit(e.target.value)} />
        <input placeholder="성적: " value={grade} onChange={(e) => setGrade(e.target.value)} />
        {/* 수정: div와 나란히 최상위에 있던 select를 여기로 이동 (JSX 최상위 요소는 하나만 가능) */}
        <select value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="주전공">주전공</option>
          <option value="복수전공">복수전공</option>
          <option value="교양필수">교양필수</option>
          <option value="교양선택">교양선택</option>
        </select>
        <button onClick={handleAddCourse}>추가</button>
      </div>

      <table className="course-table">
        <thead>
          <tr>
            <th>과목명</th>
            <th>학점</th>
            <th>성적</th>
            <th>영역</th>{/* 추가: 영역 칸 */}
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
              {/* 수정: 영역을 글자로만 보여주던 칸을 select로 바꿔서 표 안에서 바로 고를 수 있게 함 */}
              <td>
                <select
                  value={c.area || ""} // || "" → 영역 없이 저장된 옛 과목은 "선택"으로 보이게
                  onChange={(e) =>
                    // map으로 i번째 줄만 바꾼 새 배열을 만듦 (state 배열을 직접 고치면 React가 변화를 못 알아챔)
                    // { ...course, area: 값 } → 나머지 값은 그대로 복사하고 area만 덮어씀
                    setCourses(courses.map((course, index) =>
                      index === i ? { ...course, area: e.target.value } : course
                    ))
                  }
                >
                  <option value="">선택</option>
                  <option value="주전공">주전공</option>
                  <option value="복수전공">복수전공</option>
                  <option value="교양필수">교양필수</option>
                  <option value="교양선택">교양선택</option>
                </select>
              </td>
              <td>{c.grade === "P" ? "-" : gradepoint[c.grade]}</td>
              <td>{c.grade === "P" ? "-" : gradepoint[c.grade] * c.credit}</td>
              <td><button className="delete-btn" onClick={() => setCourses(courses.filter((_, index) => index !== i))}>삭제</button></td>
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

      {/* 수정: 사라졌던 .area 박스와 map을 되살림. map이 없으면 name이 영역 이름이 아니라 과목명 입력칸 상태값이 됨 */}
      {/* required의 영역마다 "들은 학점 / 필요 학점 (남은 학점)"과 진행 막대를 한 줄씩 표시 */}
      {/* Math.max(0, ...) → 필요 학점을 넘겨 들어도 남은 학점이 음수가 안 되게 */}
      {/* 수정: 위 두 줄 설명 주석을 .gpa 안에서 여기로 옮김 */}
      <div className="area">
        {Object.keys(required).map((name) => (
          <div className="area-row" key={name}>
            <div className="area-text">
              <strong>{name}</strong>
              <span>{getAreaCredits(name)} / {required[name]} (남은 학점 {Math.max(0, required[name] - getAreaCredits(name))})</span>
            </div>
            <div className="bar">
              {/* 수정: 빈칸 ____를 (들은 학점 / 필요 학점) * 100으로 채움. Math.min(100, ...)은 막대가 100%를 넘지 않게 */}
              <div
                className="bar-fill"
                style={{ width: `${Math.min(100, (getAreaCredits(name) / required[name]) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
    // 수정: 위 </div>는 맨 위 return의 <div>를 닫는 것. 빠져 있어서 빌드 에러가 났음
  );
  }
export default CourseForm;
