/** 글을 앞에서부터 조금씩 늘려 가며 차례로 돌려주는 비동기 제너레이터의 설정 */
export interface StreamTextOptions {
  /** 조각 사이 간격(밀리초). 기본 30 */
  delayMs?: number;
  /** 전체를 몇 조각 이하로 나눌지. 글이 길어도 전체 시간이 늘지 않게 한다. 기본 45 */
  maxChunks?: number;
  /** 중단 신호. 신호가 오면 더 돌려주지 않는다. */
  signal?: AbortSignal;
  /** 기다리는 방법(테스트에서 바꾼다). 기본은 setTimeout */
  wait?: (ms: number) => Promise<void>;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });

/**
 * 글을 글자(이모지·조합 문자는 한 글자로 센다) 단위로 앞에서부터 늘려 가며 돌려준다.
 * 마지막에는 항상 전체 글을 돌려준다. 사서와의 대화처럼 답이 한꺼번에 나타나지 않게 보일 때 쓴다.
 */
export async function* streamText(
  text: string,
  { delayMs = 30, maxChunks = 45, signal, wait = sleep }: StreamTextOptions = {},
): AsyncGenerator<string, void, undefined> {
  const graphemes = Array.from(segmenter.segment(text), (s) => s.segment);
  if (graphemes.length === 0) return;
  const step = Math.max(1, Math.ceil(graphemes.length / Math.max(1, maxChunks)));
  for (let end = step; ; end += step) {
    if (signal?.aborted) return;
    const last = end >= graphemes.length;
    yield last ? text : graphemes.slice(0, end).join("");
    if (last) return;
    await wait(delayMs);
  }
}
