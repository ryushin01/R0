// 그림 파일을 import하면 Vite가 해시 붙은 주소로 바꿔 줍니다.
import mark from "../../brand/logo-mark-256.webp";

export interface LogoProps {
  size?: number;
  /** 접근 가능한 이름. 비우면 장식으로 숨긴다. */
  title?: string;
}

/**
 * R0 로고: 흰 리본으로 쓴 R(검은 바탕을 걷어 낸 판). 원본은 brand/logo-original.jpg,
 * 출처는 Magnific(옛 Freepik) 무료 벡터 — README 서드파티 고지와 바닥글에 표기한다.
 */
export function Logo({ size = 56, title }: LogoProps) {
  return (
    <img
      src={mark}
      width={size}
      height={size}
      // 이름이 없으면 alt=""로 장식 처리해 스크린리더가 건너뜁니다.
      alt={title ?? ""}
      // 그림 풀기를 화면 그리기와 따로 해 첫 화면을 막지 않습니다.
      decoding="async"
      style={{ display: "block", filter: "drop-shadow(0 0 6px rgba(46,160,210,0.55))" }}
    />
  );
}
