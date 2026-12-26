import { SCHOOL_TAB } from "../lib/bookmarklet";

// 학교 사이트를 여는 링크. 학교 탭 하나를 계속 다시 써서 탭이 쌓이지 않음.
// noopener를 붙이지 않아야 북마크가 이 학점계산기 탭으로 돌아올 수 있어서, 학교 주소에만 써야 함
function SchoolLink({ href, className, children }) {
  return (
    <a className={className} href={href} target={SCHOOL_TAB} referrerPolicy="no-referrer">
      {children}
    </a>
  );
}

export default SchoolLink;
