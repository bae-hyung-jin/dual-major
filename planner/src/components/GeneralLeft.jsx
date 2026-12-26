import { getGeneralLeft } from "../lib/general";
import Fold from "./Fold";

const getName = (course) => `${course.name}${course.taking ? "(수강 중)" : ""}`;

// 안내서에서 읽은 교양필수 가운데 아직 안 들은 과목
function GeneralLeft({ list, courses, geRequired, view, setView }) {
  const groups = getGeneralLeft(list, courses, geRequired);
  if (groups.length === 0) return <p className="hint">안내서에 있는 교양필수를 모두 들었어요.</p>;

  return (
    <Fold foldKey="general" view={view} setView={setView} title="남은 교양필수">
      <ul className="plain-list">
        {groups.map((group) => {
          // 기초학업(계열)은 계열마다 나눠서 보여 줌
          const fields = [...new Set(group.courses.map((c) => c.field))];
          return (
            <li key={group.area}>
              <strong>{group.area} {group.left}학점:</strong>{" "}
              {fields.length === 1 && group.courses.map(getName).join(", ")}
              {group.need === "choose" && (fields.length === 1 ? " 중에서 골라요" : "내 계열과 다른 계열에서 1과목씩 들어야 해요")}
              {fields.length > 1 && (
                <ul className="plain-list">
                  {fields.map((field) => (
                    <li key={field}>
                      {field}: {group.courses.filter((c) => c.field === field).map(getName).join(", ")}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </Fold>
  );
}

export default GeneralLeft;
