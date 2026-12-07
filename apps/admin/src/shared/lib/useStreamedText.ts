// [파일 설명] 글을 앞에서부터 조금씩 보여 주는 훅(데모 대화의 자동 답 연출)
// streamText: 글을 조각조각 내보내는 비동기 생성기(async function*). for await로 하나씩 받습니다.
import { streamText } from "@r0/web-kit";
import { useEffect, useState } from "react";

// 이 기기가 "동작 줄이기"를 켰는지(운영체제 접근성 설정)
function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// enabled이면 글을 앞에서부터 차례로 보여 주고, 아니면 처음부터 전체를 보여 줍니다.
// "동작 줄이기"가 켜져 있으면 늘 전체를 바로 보여 줍니다. 글이 바뀌면 처음부터 다시 흘립니다.
export function useStreamedText(text: string, enabled: boolean): string {
  const animate = enabled && !prefersReducedMotion();
  // 어떤 글(text)의 어디까지(part)를 보였는지 함께 저장해, 글이 바뀐 순간 옛 글의 진행이 섞이지 않게 합니다.
  const [progress, setProgress] = useState({ text: "", part: "" });

  useEffect(() => {
    // 흘리지 않을 때는 effect가 할 일이 없습니다(전체 글은 아래에서 바로 돌려줌).
    if (!animate) return;
    // AbortController: 컴포넌트가 사라지거나 글이 바뀌면 진행 중인 흘리기를 멈추는 신호입니다.
    const controller = new AbortController();
    // effect 함수 자체는 async일 수 없어(정리 함수를 돌려줘야 함) 안에서 즉시 실행하는 async 함수를 씁니다. void는 Promise를 일부러 기다리지 않는다는 표시입니다.
    void (async () => {
      for await (const part of streamText(text, { signal: controller.signal })) {
        setProgress({ text, part });
      }
    })();
    // 정리 함수: 다음 effect가 돌기 전이나 사라질 때 흘리기를 멈춥니다.
    return () => controller.abort();
    // 글이나 흘리기 여부가 바뀔 때만 effect를 다시 돌립니다.
  }, [text, animate]);

  if (!animate) return text;
  // 지금 글의 진행이면 그만큼, 아직 시작 전이면 빈 글
  return progress.text === text ? progress.part : "";
}
