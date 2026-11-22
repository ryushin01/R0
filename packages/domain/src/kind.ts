import type { Kind } from "./schemas.ts";

export interface KindLabels {
  /** 자료 이름 */
  item: string;
  /** 만든 사람(저자·아티스트) */
  creator: string;
  /** 펴낸 곳(출판사·발매사) */
  maker: string;
  /** 식별번호(ISBN·바코드) */
  code: string;
  /** 펴낸 해(출판 연도·발매 연도) */
  year: string;
}

const LABELS: Record<Kind, KindLabels> = {
  book: { item: "도서", creator: "저자", maker: "출판사", code: "ISBN", year: "출판 연도" },
  music: { item: "음반", creator: "아티스트", maker: "발매사", code: "바코드", year: "발매 연도" },
};

/** 자료 유형에 맞는 화면 용어(도서: 저자·출판사·ISBN, 음반: 아티스트·발매사·바코드) */
export function kindLabels(kind: Kind): KindLabels {
  return LABELS[kind];
}
