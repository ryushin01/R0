import { assignInlineVars } from "@vanilla-extract/dynamic";

import * as s from "./cover.css.ts";

export interface BookCoverProps {
  title: string;
  author: string;
  kdc: string;
  coverUrl?: string | null;
  coverCredit?: string | null;
  /** 목록처럼 옆에 제목이 이미 있으면 true(표지를 장식으로 숨김) */
  decorative?: boolean;
}

const KDC_HUE: Record<string, number> = {
  "000": 210,
  "100": 265,
  "200": 35,
  "300": 160,
  "400": 190,
  "500": 225,
  "600": 320,
  "700": 95,
  "800": 200,
  "900": 15,
};

/**
 * 표지. 표지 주소가 있으면(YES24·업로드) 출처와 함께 그림을, 없으면 R0가 직접 그린
 * 글자 표지(분류별 색)를 보여 준다. 표지 그림 파일은 저장소에 넣지 않는다.
 */
export function BookCover({
  title,
  author,
  kdc,
  coverUrl,
  coverCredit,
  decorative = false,
}: BookCoverProps) {
  if (coverUrl) {
    return (
      <figure className={s.figure}>
        <img
          className={s.image}
          src={coverUrl}
          alt={decorative ? "" : `「${title}」 표지`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
        {coverCredit ? <figcaption className={s.credit}>{coverCredit}</figcaption> : null}
      </figure>
    );
  }
  return (
    <div
      className={s.cover}
      style={assignInlineVars({ [s.hue]: String(KDC_HUE[kdc] ?? 195) })}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : `「${title}」 글자 표지`}
    >
      <span className={s.kdc}>KDC {kdc}</span>
      <p className={s.title}>{title}</p>
      <span className={s.author}>{author}</span>
    </div>
  );
}
