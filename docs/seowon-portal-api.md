# 서원대 포털 성적 API 메모 (2026-12-15)
서버: https://info.seowon.ac.kr (넥사크로 기반, 화면 /vue/M106021)
데이터 요청: POST, application/json, ?menuId=M106021&pgmId=P004511, 세션 쿠키 SESSIONID

## 로그인
- GET /por/ln (SESSIONID 받기)
- POST /por/lgin, form: uid, password → 302 mn

## 학기 목록
- POST /sch/sgra/SgradcCtr/findStdntGradeSyyList.do
- body {"dsParam":{"stuno":"<학번>"}} → dsSgra251[]{syy,smtCd,smtNm}

## 학기별 성적
- POST /sch/sgra/SgradcCtr/findGradeMastrDtlsStuList.do
- body {"dsParam":{"syy":"2026","smtCd":"10"}}
- → dsSgra211[]: subjtNm 과목명, cmpsjCdt 학점, cmpsjGradeGrdCd 성적, cmpsjGp 평점, syy, smtNm, cmpsjDivCd 이수구분, subjtCd

## 코드표
- POST /com/cmsv/CodeCtr/findCodeComboList.do
- body {"cmmnCd":"SLES0100|SCUR0100|SGRA0200","dataSet":"dsSmtCd|dsCmpsjDivCd|dsCmpsjGradeGrdCd","textMode":"N|N|N","useYn":"1|1|1"}

이수구분: 01 전공필수, 02 전공선택, 03 교양필수, 04 교양선택, 34 교직, 05 공통, 06 일반선택, 07 부전공필수, 51 부전공선택, 09 복수전공필수, 52 복수전공선택, 08 교직필수, 17 교직선택, 18 선전, 35 선교, 26 연계전공선택, 27 연계전공필수, 53 융합전공필수, 54 융합전공선택, 33 논연, 80 군이러닝
성적: A+ A B+ B C+ C D+ D F I N P W R (A0 없음). 평점 제외 후보: I N P W R
학기: 00 전학기, 10 1학기, 11 여름, 20 2학기, 21 겨울, 30 3학기, 40 4학기
