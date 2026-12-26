import { useState } from "react";
import { contactUrl, makeReport } from "../lib/contact";
import ContactLink from "./ContactLink";

// 무언가 안 됐다는 안내 옆의 문의하기. place = 화면 이름, problem = 무엇이 안 됐는지(미리 정해 둔 글)
function ContactHelp({ place, problem }) {
  const [copied, setCopied] = useState(""); // "", "ok", "fail"
  if (!contactUrl) return null;

  const report = makeReport(place, problem);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  };

  return (
    <div className="contact-help">
      <span>계속 안 되면 알려 주세요.</span>
      <ContactLink />
      <button type="button" className="sub-btn" onClick={copy}>오류 내용 복사</button>
      <span role="status" className="contact-status">
        {copied === "ok" && "복사했어요. 문의 폼의 내용 칸에 붙여 넣어 주세요. 학번, 비밀번호, 성적은 적지 마세요."}
        {copied === "fail" && `복사가 막혔어요. 이대로 적어 주세요. ${report.replace("\n", ", ")}`}
      </span>
    </div>
  );
}

export default ContactHelp;
