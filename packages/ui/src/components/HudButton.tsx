import type { ButtonHTMLAttributes } from "react";

import { hudButton, type HudButtonVariants } from "./hud.css.ts";

// 버튼의 모든 HTML 속성 + 모양 선택(크기·색·꽉 참). NonNullable로 "선택 안 함(undefined)" 묶음을 빼고 합칩니다.
export type HudButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  NonNullable<HudButtonVariants>;

/** HUD 버튼. 링크 모양이 필요하면 `hudButton()` 클래스를 링크에 붙인다. */
export function HudButton({
  size,
  tone,
  block,
  className,
  // type 기본값을 "button"으로: 폼 안에서 실수로 제출(submit)되지 않게 합니다.
  type = "button",
  ...rest
}: HudButtonProps) {
  return (
    <button
      type={type}
      // 모양 클래스와 바깥에서 준 클래스를 합칩니다(빈 값은 빼고).
      className={[hudButton({ size, tone, block }), className].filter(Boolean).join(" ")}
      {...rest}
    />
  );
}
