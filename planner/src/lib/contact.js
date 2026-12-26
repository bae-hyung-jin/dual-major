import { CONTACT_URL } from "../data/contact.js";

// 열어도 되는 주소면 그대로, 비었거나 잘못 넣었으면 ""(문의하기를 숨김).
// 구글 폼의 편집 주소(/edit)는 만든 사람만 열 수 있어서 쓰지 않음
export const checkContactUrl = (url) => {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    const isEditPage = hostname === "docs.google.com" && pathname.endsWith("/edit");
    return protocol === "https:" && !isEditPage ? url : "";
  } catch {
    return "";
  }
};

export const contactUrl = checkContactUrl(CONTACT_URL);

// 문의에 붙여 넣을 글. 미리 정해 둔 화면 이름과 문제만 넣고, 학생이 넣은 내용은 넣지 않음
export const makeReport = (place, problem) => `화면: ${place}\n문제: ${problem}`;
