import { useState } from "react";
import { getGuideLabel, getGuides } from "../lib/guide";
import ContactHelp from "./ContactHelp";
import PdfCoursePreview from "./PdfCoursePreview";
import RequirementPicker from "./RequirementPicker";
import SchoolLink from "./SchoolLink";

const GUIDES = getGuides();

const PROBLEMS = {
  scan: "글자가 없는 PDF예요. 종이를 스캔했거나 사진으로 만든 파일은 읽을 수 없어요. 글자를 드래그할 수 있는 PDF를 넣어 주세요.",
  unknown: "교과과정표나 졸업 이수학점 표를 찾지 못했어요. 과목명과 학점 칸이 있는 표인지 확인해 주세요.",
  PasswordException: "비밀번호가 걸린 PDF예요. 비밀번호를 푼 파일을 넣어 주세요.",
  InvalidPDFException: "PDF 파일이 아니거나 파일이 깨졌어요.",
};

// PDF를 넣으면 무슨 표가 들어 있는지 보고, 과목 목록이나 졸업 요건으로 바꿔 줌.
// place = 놓인 화면("curriculum"이면 교과과정표, "settings"면 새 안내서). 어느 쪽에 어떤 PDF를 넣어도 읽음
function PdfPanel({ place, settings, onApplyGuide, onAddItems }) {
  const [progress, setProgress] = useState(""); // 읽는 중에 보여 줄 글. ""이면 안 읽는 중
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // 같은 파일을 다시 골라도 onChange가 불리게 비움
    if (!file) return;

    setResult(null);
    setMessage("");
    setError("");
    setProgress("PDF를 여는 중이에요.");
    try {
      // PDF를 읽는 코드는 커서, 파일을 고른 이때 처음 불러옴
      const [{ openPdf }, { analyzePages }] = await Promise.all([
        import("../lib/pdf/open.js"),
        import("../lib/pdf/analyze.js"),
      ]);
      const { pages, cut } = await openPdf(file, (page, count) => setProgress(`${count}쪽 중 ${page}쪽을 읽고 있어요.`));
      const found = analyzePages(pages);
      if (PROBLEMS[found.kind]) setError(PROBLEMS[found.kind]);
      else setResult({ ...found, cut });
    } catch (problem) {
      setError(PROBLEMS[problem?.name] ?? "PDF를 읽지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.");
    }
    setProgress("");
  };

  const finish = (nextMessage) => {
    setResult(null);
    setMessage(nextMessage);
  };

  if (result?.kind === "courses") {
    return (
      <PdfCoursePreview
        result={result}
        settings={settings}
        onAdd={(items) => {
          const text = `${items.length}과목을 교과과정표에 넣었어요.`;
          onAddItems(items, text);
          finish(place === "settings" ? text : ""); // 교과과정표 화면에서는 화면 맨 위에 알려 줌
        }}
        onCancel={() => finish("취소했어요. 바뀐 것은 없어요.")}
      />
    );
  }
  if (result?.kind === "requirements") {
    return (
      <RequirementPicker
        guide={result}
        from="pdf"
        intro={`${result.semester ? `${getGuideLabel(result.semester)} 안내서` : "안내서"}에서 ${result.years.at(-1).year}~${result.years[0].year}년 입학자의 졸업 이수학점을 찾았어요.`}
        settings={settings}
        onApply={(next) => {
          onApplyGuide(next);
          finish("새 안내서로 졸업 요건을 맞췄어요. 새 학기가 되면 다시 확인하라고 알려 줄게요.");
        }}
        onCancel={() => finish("취소했어요. 바뀐 것은 없어요.")}
      />
    );
  }

  return (
    <div>
      <p>
        {place === "settings"
          ? "학교 강의시간표 안내서 PDF를 넣으면 바뀐 졸업 요건을 찾아 줘요."
          : "학과 교과과정표 PDF를 넣으면 학년과 학기별 과목을 읽어요."}{" "}
        파일은 이 브라우저에서만 읽어요.
      </p>
      <label className={progress ? "main-btn file-btn busy" : "main-btn file-btn"}>
        PDF 고르기
        <input type="file" accept=".pdf,application/pdf" disabled={progress !== ""} onChange={handleFile} />
      </label>
      {progress && <p className="hint" role="status">{progress}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {error && <ContactHelp place={place === "settings" ? "설정" : "교과과정표"} problem={error} />}
      {message && <p className="notice" role="status">{message}</p>}
      {place === "settings" && (
        <p className="hint">
          안내서 받기:{" "}
          {GUIDES.map(({ label, url }, i) => (
            <span key={url}>
              {i > 0 && ", "}
              <SchoolLink href={url}>{label}</SchoolLink>
            </span>
          ))}
          . 새 학기 것이 아직 없으면 지난 학기 것을 써도 돼요.
        </p>
      )}
    </div>
  );
}

export default PdfPanel;
