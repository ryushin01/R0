import { type CoverDesign, coverDesign } from "@r0/domain";
// assignInlineVars: vanilla-extract CSS 변수에 값을 넣는 style 객체를 만듭니다(책마다 다른 색을 CSS에 넘김).
import { assignInlineVars } from "@vanilla-extract/dynamic";
import { useState } from "react";

import * as s from "./cover.css.ts";
import { visuallyHidden } from "./crt.css.ts";

export interface BookCoverProps {
  title: string;
  author: string;
  kdc: string;
  /** 분야(장르): 생성 표지의 바탕색을 분야마다 다르게 한다 */
  category?: string;
  /** 책마다 다른 생성 표지 무늬를 정하는 값(ISBN 등). 없으면 제목·저자 */
  seed?: string;
  /** 자료 유형: 생성 표지의 아이콘이 달라진다(없으면 도서) */
  kind?: "book" | "music";
  coverUrl?: string | null;
  coverCredit?: string | null;
  /** 표지 출처의 상품 페이지(있으면 출처 표기를 링크로 건다) */
  coverHref?: string | null;
  /** 목록처럼 옆에 제목이 이미 있으면 true(표지를 장식으로 숨김) */
  decorative?: boolean;
}

/** 생성 표지의 아이콘: 도서는 펼친 책, 음반은 디스크. 그림 파일 없이 SVG로 그린다. */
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

/** 생성 표지의 무늬(SVG, 장식). 200×300 좌표에 그리고 표지 크기에 맞춰 늘인다. */
function CoverPattern({ design }: { design: CoverDesign }) {
  // 무늬 색: 책마다 다른 색상각(hsl의 채도·밝기는 고정)
  const stroke = `hsl(${design.accentHue} 70% 62%)`;
  const v = design.variant;
  // 표지 가운데(100, 150)를 중심으로 무늬를 기울입니다.
  const rotate = `rotate(${design.angle} 100 150)`;
  let marks;
  // 무늬 종류마다 다른 SVG 모양을 만듭니다. 좌표에 variant(0~3)를 섞어 같은 종류라도 책마다 조금씩 다릅니다.
  switch (design.pattern) {
    case "stripes":
      marks = (
        <g transform={rotate} stroke={stroke} strokeWidth={3 + v * 2}>
          {Array.from({ length: 9 }, (_, i) => (
            <line
              key={i}
              x1={-100}
              x2={300}
              y1={i * (34 + v * 6) - 20}
              y2={i * (34 + v * 6) - 20}
            />
          ))}
        </g>
      );
      break;
    case "rings":
      marks = (
        <g transform={rotate} stroke={stroke} strokeWidth={2} fill="none">
          {Array.from({ length: 7 }, (_, i) => (
            <circle key={i} cx={v % 2 ? 190 : 10} cy={v < 2 ? 40 : 200} r={18 + i * (16 + v * 3)} />
          ))}
        </g>
      );
      break;
    case "grid":
      marks = (
        <g transform={rotate} fill={stroke}>
          {Array.from({ length: 49 }, (_, i) => (
            <rect
              key={i}
              x={(i % 7) * 34 - 20}
              y={Math.floor(i / 7) * 34 + 10}
              width={8 + v * 3}
              height={8 + v * 3}
            />
          ))}
        </g>
      );
      break;
    case "waves":
      marks = (
        <g stroke={stroke} strokeWidth={2.5} fill="none">
          {Array.from({ length: 8 }, (_, i) => {
            const y = 20 + i * 36;
            const a = 10 + v * 5;
            return (
              <path
                key={i}
                // Q(곡선)와 T(이어지는 곡선)로 물결을 그립니다.
                d={`M-10 ${y} Q 40 ${y - a} 90 ${y} T 190 ${y} T 290 ${y}`}
                transform={`translate(${(design.angle % 50) - 25} 0)`}
              />
            );
          })}
        </g>
      );
      break;
    case "band":
      marks = (
        <g transform={rotate} fill={stroke}>
          <rect x={-100} y={60 + v * 30} width={400} height={44 + v * 8} />
          <rect x={-100} y={124 + v * 34} width={400} height={6} />
        </g>
      );
      break;
    default:
      marks = (
        <g transform={rotate} fill={stroke}>
          {Array.from({ length: 60 }, (_, i) => (
            <circle
              key={i}
              cx={(i % 6) * 38 + (Math.floor(i / 6) % 2) * 19 + 5}
              cy={Math.floor(i / 6) * 32 + 8}
              r={2 + ((i + v) % 4)}
            />
          ))}
        </g>
      );
  }
  return (
    <svg
      className={s.pattern}
      viewBox="0 0 200 300"
      // slice: 표지 비율이 달라도 빈틈 없이 채우고 넘치는 부분은 자릅니다(CSS의 cover와 같음).
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {marks}
    </svg>
  );
}

/**
 * 표지. 표지 주소가 있으면(YES24·업로드) 출처와 함께 그림을, 없거나 받지 못하면 R0가 그리는
 * 생성 표지(분류·분야 색, 책마다 다른 무늬, 책·디스크 아이콘, 제목·저자)를 보여 준다.
 * 표지 그림 파일은 저장소에 넣지 않으므로 오프라인에서도 생성 표지로 책이 구별된다.
 */
export function BookCover({
  title,
  author,
  kdc,
  category,
  seed,
  kind = "book",
  coverUrl,
  coverCredit,
  coverHref,
  decorative = false,
}: BookCoverProps) {
  // 표지 그림을 받지 못하면(오프라인·차단·주소 만료) 생성 표지로 대신한다.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  // 표지 주소가 있고 아직 실패하지 않았으면 그림을 보입니다. 실패한 주소를 기억해 두어, 주소가 바뀌면 다시 시도합니다.
  if (coverUrl && coverUrl !== failedUrl) {
    return (
      <figure className={s.figure}>
        <img
          className={s.image}
          src={coverUrl}
          // 옆에 제목이 있는 목록에서는 장식(alt="")으로, 아니면 책 제목을 넣은 대체 글자
          alt={decorative ? "" : `「${title}」 표지`}
          // 화면에 가까워질 때 받습니다(지연 로딩).
          loading="lazy"
          decoding="async"
          // 다른 사이트 그림에 우리 주소를 보내지 않습니다.
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(coverUrl)}
        />
        {coverCredit ? (
          <figcaption className={s.credit}>
            {coverHref ? (
              <a href={coverHref} target="_blank" rel="noreferrer">
                {coverCredit}
                {/* 새 창으로 열린다는 것을 스크린리더에 알립니다. */}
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
  const design = coverDesign({ seed: seed ?? `${title}|${author}`, kdc, category });
  return (
    <div
      className={s.cover}
      data-pattern={design.pattern}
      // 바탕 색상각을 CSS 변수로 넘깁니다. 나머지 색은 CSS가 이 값에서 계산합니다.
      style={assignInlineVars({ [s.hue]: String(design.hue) })}
      // 그림 역할(role="img")과 이름을 붙여 안의 글자를 하나씩 읽지 않고 "○○ 생성 표지"로 한 번에 읽게 합니다.
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : `「${title}」 생성 표지`}
    >
      <CoverPattern design={design} />
      <span className={s.kdc}>KDC {kdc}</span>
      <ThumbIcon kind={kind} />
      <p className={s.title}>{title}</p>
      <span className={s.author}>{author}</span>
    </div>
  );
}
