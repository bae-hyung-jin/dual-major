import { contactUrl } from "../lib/contact";

// 새 탭으로 문의 폼을 여는 링크. 주소가 아직 없으면 안 보임
function ContactLink() {
  if (!contactUrl) return null;
  return (
    <a className="contact-link" href={contactUrl} target="_blank" rel="noopener noreferrer">
      문의하기<span className="only-reader"> (새 탭에서 열려요)</span>
    </a>
  );
}

export default ContactLink;
