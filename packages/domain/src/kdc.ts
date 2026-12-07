import { at } from "./rules.ts";

// 한국십진분류법(KDC) 주류. 검색 필터·서가 안내·통계에서 함께 쓴다.
export interface KdcClass {
  code: string;
  name: string;
  /** 화면의 넓은 자간 영문 제목 */
  label: string;
  /** 자료실 위치 */
  room: string;
}

// KDC 주류 열 개(000~900). readonly 배열이라 실수로 바꾸지 못합니다.
export const KDC_CLASSES: readonly KdcClass[] = [
  { code: "000", name: "총류", label: "GENERALITIES", room: "2층 인문 자료실" },
  { code: "100", name: "철학", label: "PHILOSOPHY", room: "2층 인문 자료실" },
  { code: "200", name: "종교", label: "RELIGION", room: "2층 인문 자료실" },
  { code: "300", name: "사회과학", label: "SOCIAL SCIENCES", room: "2층 사회과학 자료실" },
  { code: "400", name: "자연과학", label: "NATURAL SCIENCES", room: "3층 과학 자료실" },
  { code: "500", name: "기술과학", label: "TECHNOLOGY", room: "3층 과학 자료실" },
  { code: "600", name: "예술", label: "ARTS", room: "3층 예술 자료실" },
  { code: "700", name: "언어", label: "LANGUAGE", room: "2층 인문 자료실" },
  { code: "800", name: "문학", label: "LITERATURE", room: "1층 문학 자료실" },
  { code: "900", name: "역사", label: "HISTORY", room: "2층 인문 자료실" },
];

export const KDC_CODES = KDC_CLASSES.map((k) => k.code);

export function kdcClass(code: string): KdcClass {
  // 모르는 번호면 000(총류)로 대신합니다.
  return KDC_CLASSES.find((k) => k.code === code) ?? at(KDC_CLASSES, 0);
}

/** 청구기호 만들기: 분류기호 + 저자 두 글자 + 제목 첫소리. 예) 813.7-한강ㅊ */
export function callNumber(kdc: string, category: string, author: string, title: string): string {
  const base = CATEGORY_CLASS[category] ?? kdc;
  // 저자 이름에서 공백을 빼고 앞 두 글자(저자 기호)
  const authorMark = author.replace(/\s/g, "").slice(0, 2);
  const first = title.trim().charAt(0);
  return `${base}-${authorMark}${initialConsonant(first)}`;
}

// 세부 분류마다 대표 분류기호. 스냅숏·YES24 분야 이름에 맞춰 고른 값입니다.
/** 세부 분류별 KDC 분류기호(대표값). 없으면 주류 번호를 쓴다. */
const CATEGORY_CLASS: Record<string, string> = {
  한국소설: "813.7",
  한국문학: "810.8",
  한국시: "811.7",
  영미소설: "843",
  독일소설: "853",
  독일문학: "850",
  프랑스소설: "863",
  러시아소설: "892.83",
  일본소설: "833.6",
  중국소설: "823.7",
  중남미소설: "873",
  이탈리아소설: "883",
  서양철학: "160",
  동양철학: "150",
  심리학: "180",
  불교: "220",
  기독교: "230",
  정치학: "340",
  경제학: "320",
  사회학: "330",
  군사학: "390",
  천문학: "440",
  생물학: "470",
  물리학: "420",
  미술: "600",
  한국사: "911",
  기행: "981",
  총류: "000",
  판타지소설: "813.6",
  SF소설: "813.6",
  라이트노벨: "813.6",
  추리소설: "813.6",
  가요: "670",
  팝: "670",
  클래식: "675",
  재즈: "670",
  OST: "670",
  음악: "670",
  컴퓨터: "000",
  요리: "590",
  건강: "510",
  건축: "540",
  수학: "410",
  영어: "740",
  일본어: "730",
  디자인: "650",
  만화: "650",
};

// 한글 첫소리 19개를 유니코드 순서대로 늘어놓은 글자
const CHOSEONG = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";

/** 한글 음절의 첫소리. 한글이 아니면 그 글자를 그대로 돌려준다. */
export function initialConsonant(char: string): string {
  // 한글 음절은 U+AC00(가)부터 11,172자가 첫소리×가운뎃소리×끝소리 순서로 놓여 있습니다.
  const code = char.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return char;
  // 첫소리 하나에 588자(가운뎃소리 21 × 끝소리 28)씩이라 588로 나눈 몫이 첫소리 번호입니다.
  return CHOSEONG.charAt(Math.floor(code / 588));
}
