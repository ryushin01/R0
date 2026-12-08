// [파일 설명] 대화 말풍선의 글. 데모 이용자의 답은 글자가 조금씩 나타나는(스트리밍) 연출을 씁니다.
import { useStreamedText } from "@/shared/lib";

import * as s from "./messages.css.ts";

// 말풍선 글. streaming이면 글이 조금씩 나타납니다.
// 보이는 글은 스크린리더에서 숨기고(aria-hidden), 전체 글을 화면 밖에 한 번에 두어
// 글자가 늘 때마다 읽히지 않고 메시지가 도착했을 때 한 번만 읽히게 합니다.
export function StreamedBody({ text, streaming }: { text: string; streaming: boolean }) {
  // 지금까지 보일 만큼의 글(동작 줄이기면 전체)
  const shown = useStreamedText(text, streaming);
  if (!streaming) return <>{text}</>;
  return (
    <>
      {/* 눈에 보이는 글(조금씩 늘어남). 스크린리더는 건너뜁니다. */}
      <span aria-hidden="true">{shown}</span>
      {/* 화면 밖 글(srOnly): 눈에는 안 보이고 스크린리더만 전체를 한 번 읽습니다. */}
      <span className={s.srOnly}>{text}</span>
    </>
  );
}
