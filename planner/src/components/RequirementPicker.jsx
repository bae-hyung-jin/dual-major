import { useState } from "react";
import { GE_AREAS } from "../data/constants";
import { compareGeneral } from "../lib/general";
import { getGuideSemester } from "../lib/guide";
import { pickGeneral } from "../lib/pdf/findGeneral";
import { addDivisions, applyRequirement } from "../lib/pdf/findRequirements";

const byName = (a, b) => a.name.localeCompare(b.name, "ko");

// 안내서의 표에서 입학 연도와 학과를 골라 졸업 요건을 채움. 누르기 전에 무엇이 바뀌는지 보여 줌.
// from: "app"(앱에 든 안내서) | "pdf"(직접 넣은 안내서). onCancel이 없으면 취소 단추를 안 보여 줌
function RequirementPicker({ guide, from, intro, settings, onApply, onCancel }) {
  const { years, general: generalVersions } = guide;
  // 전에 채운 적이 있으면 그때 고른 값으로 시작 → 학기마다 비교만 하면 됨
  const last = settings.guide;
  const [year, setYear] = useState(years.some((y) => y.year === last?.year) ? last.year : "");
  const [majorName, setMajorName] = useState(last?.major ?? "");
  // 설정 화면에서는 위에 있는 전공 유형을 따라가고, 교과과정표 화면의 PDF에서는 여기서 고름
  const [pickedType, setPickedType] = useState(settings.majorType);
  const isDouble = (from === "app" ? settings.majorType : pickedType) === "double";
  const [secondName, setSecondName] = useState(last?.second ?? "");

  // 학과 이름은 연도마다 달라서, 연도를 바꾸면 그 연도에 있는 이름일 때만 남음
  const departments = [...(years.find((y) => y.year === year)?.departments ?? [])].sort(byName);
  const majorChoices = addDivisions(departments).sort(byName);
  const major = majorChoices.find((d) => d.name === majorName);
  const second = isDouble ? departments.find((d) => d.name === secondName) : null;
  const isReady = major && (!isDouble || second);

  const renderSelect = (label, value, onChange, list) => (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={!year} onChange={(e) => onChange(e.target.value)}>
        <option value="">학과 고르기</option>
        {list.map(({ name }) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
    </label>
  );

  const next = isReady ? applyRequirement(settings, major, second) : null;
  const rows = next && [
    ["졸업 전체", settings.required.총학점, next.required.총학점, major.total],
    ...(isDouble
      ? [
          ["주전공", settings.required.주전공, next.required.주전공, major.double],
          ["복수전공", settings.required.복수전공, next.required.복수전공, second.double],
        ]
      : [["주전공", settings.required.단일전공, next.required.단일전공, major.single]]),
    ["교양", settings.required.교양, next.required.교양, major.general],
    ...GE_AREAS.filter((name) => next.geRequired[name] > 0 || settings.geRequired[name] > 0).map((name) => [
      name, settings.geRequired[name], next.geRequired[name], next.geRequired[name],
    ]),
  ];
  // 교양: 같은 학과로 다시 확인하는 거면 지난번과, 처음이면 앞선 입학 연도의 표와 비교
  const general = major ? pickGeneral(generalVersions, year, major) : null;
  const isSameAsLast = last?.general && last.year === year && last.major === majorName;
  const isSamePick = isSameAsLast && last.second === (second?.name ?? "");
  const index = generalVersions.findLastIndex((v) => v.from <= year);
  const olderTable = index > 0 ? generalVersions[index - 1] : null;
  const generalChanges = !general
    ? []
    : isSameAsLast
      ? compareGeneral(last.general, general)
      : olderTable
        ? compareGeneral(olderTable.courses, generalVersions[index].courses)
        : [];

  const changed = rows?.filter(([, before, after]) => before !== after).length;

  const handleApply = () =>
    onApply({
      ...next,
      // 어느 학기 안내서로 확인했는지 적어 두면, 새 학기가 됐을 때 다시 확인하라고 알려 줄 수 있음
      guide: { from, semester: guide.semester ?? getGuideSemester(), year, major: majorName, second: second?.name ?? "", general },
    });
  const missing = rows?.filter(([, , , found]) => found === null).map(([name]) => name) ?? [];

  return (
    <div className="panel settings">
      <p className="answer">{intro}</p>
      <div className="field-grid two picker">
        <label className="field">
          <span>입학 연도</span>
          <select value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">연도 고르기</option>
            {years.map((y) => (
              <option key={y.year} value={y.year}>{y.year}년</option>
            ))}
          </select>
        </label>
        {from === "pdf" && (
          <label className="field">
            <span>전공 유형</span>
            <select value={pickedType} onChange={(e) => setPickedType(e.target.value)}>
              <option value="single">단수전공</option>
              <option value="double">복수전공</option>
            </select>
          </label>
        )}
        {renderSelect("주전공 학과", major ? majorName : "", setMajorName, majorChoices)}
        {isDouble &&
          renderSelect("복수전공 학과", second ? secondName : "", setSecondName, departments.filter((d) => d.name !== majorName))}
      </div>

      <p className="hint">전공을 아직 안 정했으면 학부 이름만 고르세요.</p>
      {rows && last && (
        <p role="status">
          {changed === 0 ? "지금 졸업 요건과 같아요. 바뀐 학점이 없어요." : `지금 졸업 요건과 다른 학점이 ${changed}개 있어요.`}
        </p>
      )}
      {rows && (
        <ul className="preview">
          {rows.map(([name, before, after]) => (
            <li key={name}>
              <strong>{name}</strong>
              {/* 처음 채울 때는 비교할 것이 없어서 새 학점만 보여 줌 */}
              <span>{!last ? `${after}학점` : before === after ? `${after}학점 (그대로)` : `${before} → ${after}학점`}</span>
            </li>
          ))}
        </ul>
      )}
      {isSameAsLast && general && generalChanges.length === 0 && <p className="hint">교양필수 과목도 지난번과 같아요.</p>}
      {generalChanges.length > 0 && (
        <>
          <h3 className="list-title">
            {isSameAsLast ? "지난번과 달라진 교양" : `${Number(generalVersions[index].from) - 1}년 입학자까지와 다른 교양`}
          </h3>
          <ul className="plain-list">
            {generalChanges.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
      {missing.length > 0 && (
        <p className="hint warn">안내서의 표에 {missing.join(", ")} 학점이 비어 있어서 지금 값을 그대로 둬요. 학과에 확인해 주세요.</p>
      )}
      <div className="button-row">
        <button type="button" className="main-btn" disabled={!isReady} onClick={handleApply}>
          {changed === 0 && isSamePick && generalChanges.length === 0 ? "확인했어요" : "졸업 요건에 넣기"}
        </button>
        {onCancel && <button type="button" className="sub-btn" onClick={onCancel}>취소</button>}
      </div>
      <p className="hint">학교 안내서에 적힌 최소 학점이에요. 교직을 이수하거나 전과, 편입, 재직자전형이라면 다를 수 있어요.</p>
    </div>
  );
}

export default RequirementPicker;
