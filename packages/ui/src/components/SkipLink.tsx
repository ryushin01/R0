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
    // 평소에는 화면 밖에 있다가 키보드 초점을 받으면 보입니다(misc.css.ts). 누르면 본문(#main)으로 건너뜁니다.
    <a className={s.skipLink} href={target}>
      {label}
    </a>
  );
}
