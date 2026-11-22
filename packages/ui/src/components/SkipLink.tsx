import * as s from "./misc.css.ts";

/** 본문 바로가기(키보드 첫 Tab에서 보인다) */
export function SkipLink({
  target = "#main",
  label = "본문 바로가기",
}: {
  target?: string;
  label?: string;
}) {
  return (
    <a className={s.skipLink} href={target}>
      {label}
    </a>
  );
}
