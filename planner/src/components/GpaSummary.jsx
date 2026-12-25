import { getEarnedCredits, getGpa } from "../lib/calc";

function GpaSummary({ courses }) {
  const { points, average } = getGpa(courses);

  return (
    <dl className="gpa">
      <div>
        <dt>총 학점</dt>
        <dd>{getEarnedCredits(courses)}</dd>
      </div>
      <div>
        <dt>총 평점</dt>
        <dd>{points}</dd>
      </div>
      <div>
        <dt>평균 평점</dt>
        {/* 평점 있는 과목이 하나도 없으면 0.00 대신 "-" */}
        <dd>{average === null ? "-" : average.toFixed(2)}</dd>
      </div>
    </dl>
  );
}

export default GpaSummary;
