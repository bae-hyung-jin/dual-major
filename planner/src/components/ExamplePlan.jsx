import GraduationRing from "./GraduationRing";
import ProgressRow from "./ProgressRow";

// 아직 아무것도 안 넣은 사람에게, 다 넣으면 무엇이 보이는지 지어낸 숫자로 미리 보여 줌
function ExamplePlan() {
  return (
    <section className="example" aria-label="예시 화면">
      <h2 className="section-title">다 넣으면 이렇게 보여요 <span className="badge-example">예시</span></h2>
      <div className="panel plan">
        <GraduationRing done={63} pending={12} left={55}>
          <p className="big">졸업까지 최소 <span><strong>55학점</strong> 남았어요</span></p>
        </GraduationRing>
        <div className="tiles">
          <ProgressRow tile name="주전공" earned={22} pending={3} required={36} />
          <ProgressRow tile name="복수전공" earned={15} pending={6} required={36} />
          <ProgressRow tile name="교양" earned={26} pending={3} required={40} />
        </div>
      </div>
    </section>
  );
}

export default ExamplePlan;
