// 졸업까지 얼마나 왔는지 보여 주는 고리와 숫자. done + pending + left = 졸업에 필요한 학점
// 반지름이 15.9155면 둘레가 딱 100이라, 선 길이에 퍼센트를 그대로 쓸 수 있음
const CIRCLE = { cx: 18, cy: 18, r: 15.9155, fill: "none", strokeWidth: 3.6 };

function GraduationRing({ done, pending, left, children }) {
  const total = done + pending + left;
  const toPercent = (credit) => (total > 0 ? (credit / total) * 100 : 100);
  // 다 채우기 전에 100%로 보이지 않게 버림
  const percent = Math.floor(toPercent(done));

  return (
    <div className="hero">
      <div className="ring">
        <svg viewBox="0 0 36 36" role="img" aria-label={`졸업까지 ${percent}% 채웠어요`}>
          <circle {...CIRCLE} className="ring-back" />
          {pending > 0 && (
            <circle
              {...CIRCLE}
              className="ring-pending"
              strokeDasharray={`${toPercent(done + pending)} 100`}
              transform="rotate(-90 18 18)"
            />
          )}
          {done > 0 && (
            <circle {...CIRCLE} className="ring-done" strokeDasharray={`${toPercent(done)} 100`} transform="rotate(-90 18 18)" />
          )}
        </svg>
        <p aria-hidden="true"><strong>{percent}%</strong><span>채웠어요</span></p>
      </div>
      <div className="hero-text">
        {children}
        <dl className="legend">
          <div className="legend-done"><dt>채움</dt><dd>{done}</dd></div>
          {pending > 0 && <div className="legend-pending"><dt>수강 중</dt><dd>{pending}</dd></div>}
          <div className="legend-left"><dt>남음</dt><dd>{left}</dd></div>
        </dl>
      </div>
    </div>
  );
}

export default GraduationRing;
