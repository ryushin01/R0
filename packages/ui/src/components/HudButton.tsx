import type { ButtonHTMLAttributes } from "react";

import { hudButton, type HudButtonVariants } from "./hud.css.ts";

export type HudButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  NonNullable<HudButtonVariants>;

/** HUD 버튼. 링크 모양이 필요하면 `hudButton()` 클래스를 링크에 붙인다. */
export function HudButton({
  size,
  tone,
  block,
  className,
  type = "button",
  ...rest
}: HudButtonProps) {
  return (
    <button
      type={type}
      className={[hudButton({ size, tone, block }), className].filter(Boolean).join(" ")}
      {...rest}
    />
  );
}
