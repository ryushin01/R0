import { assignInlineVars } from "@vanilla-extract/dynamic";
import { useState } from "react";

import * as s from "./cover.css.ts";
import { visuallyHidden } from "./crt.css.ts";

export interface BookCoverProps {
  title: string;
  author: string;
  kdc: string;
  /** 자료 유형: 기본 썸네일의 아이콘이 달라진다(없으면 도서) */
  kind?: "book" | "music";
  coverUrl?: string | null;
  coverCredit?: string | null;
  /** 표지 출처의 상품 페이지(있으면 출처 표기를 링크로 건다) */
  coverHref?: string | null;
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

/** 기본 썸네일의 아이콘: 도서는 펼친 책, 음반은 디스크. 그림 파일 없이 SVG로 그린다. */
function ThumbIcon({ kind }: { kind: "book" | "music" }) {
  return (
    <svg
      className={s.icon}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {kind === "music" ? (
        <>
          <circle cx="24" cy="24" r="17" />
          <circle cx="24" cy="24" r="6" />
          <circle cx="24" cy="24" r="1.5" fill="currentColor" />
        </>
      ) : (
        <>
          <path d="M24 12c-4-3-10-4-16-3v27c6-1 12 0 16 3 4-3 10-4 16-3V9c-6-1-12 0-16 3z" />
          <path d="M24 12v27" />
        </>
      )}
    </svg>
  );
}

/**
 * 표지. 표지 주소가 있으면(YES24·업로드) 출처와 함께 그림을, 없으면 R0가 직접 그린
 * 기본 썸네일(분류별 색, 책·디스크 아이콘, 제목·저자)을 보여 준다. 표지 그림 파일은 저장소에 넣지 않는다.
 */
export function BookCover({
  title,
  author,
  kdc,
  kind = "book",
  coverUrl,
  coverCredit,
  coverHref,
  decorative = false,
}: BookCoverProps) {
  // 표지 그림을 받지 못하면(오프라인·차단·주소 만료) 기본 썸네일로 대신한다.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (coverUrl && coverUrl !== failedUrl) {
    return (
      <figure className={s.figure}>
        <img
          className={s.image}
          src={coverUrl}
          alt={decorative ? "" : `「${title}」 표지`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(coverUrl)}
        />
        {coverCredit ? (
          <figcaption className={s.credit}>
            {coverHref ? (
              <a href={coverHref} target="_blank" rel="noreferrer">
                {coverCredit}
                <span className={visuallyHidden}> (새 창)</span>
              </a>
            ) : (
              coverCredit
            )}
          </figcaption>
        ) : null}
      </figure>
    );
  }
  return (
    <div
      className={s.cover}
      style={assignInlineVars({ [s.hue]: String(KDC_HUE[kdc] ?? 195) })}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : `「${title}」 기본 표지`}
    >
      <span className={s.kdc}>KDC {kdc}</span>
      <ThumbIcon kind={kind} />
      <p className={s.title}>{title}</p>
      <span className={s.author}>{author}</span>
    </div>
  );
}
