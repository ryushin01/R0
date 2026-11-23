import { useStreamedText } from "@/shared/lib";

import * as s from "./messages.css.ts";

/**
 * 말풍선 글. `streaming`이면 글이 조금씩 나타난다.
 * 보이는 글은 스크린리더에서 숨기고(`aria-hidden`), 전체 글을 화면 밖에 한 번에 두어
 * 글자가 하나씩 늘 때마다 읽히지 않고 메시지가 도착했을 때 한 번만 읽히게 한다.
 */
export function StreamedBody({ text, streaming }: { text: string; streaming: boolean }) {
  const shown = useStreamedText(text, streaming);
  if (!streaming) return <>{text}</>;
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className={s.srOnly}>{text}</span>
    </>
  );
}
