import { streamText } from "@r0/web-kit";
import { useEffect, useState } from "react";

/** 이 기기가 "동작 줄이기"를 켰는지 */
function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * `enabled`이면 글을 앞에서부터 차례로 보여 주고, 아니면 처음부터 전체를 보여 준다.
 * "동작 줄이기"가 켜져 있으면 늘 전체를 바로 보여 준다. 글이 바뀌면 처음부터 다시 흘린다.
 */
export function useStreamedText(text: string, enabled: boolean): string {
  const animate = enabled && !prefersReducedMotion();
  const [progress, setProgress] = useState({ text: "", part: "" });

  useEffect(() => {
    if (!animate) return;
    const controller = new AbortController();
    void (async () => {
      for await (const part of streamText(text, { signal: controller.signal })) {
        setProgress({ text, part });
      }
    })();
    return () => controller.abort();
  }, [text, animate]);

  if (!animate) return text;
  return progress.text === text ? progress.part : "";
}
