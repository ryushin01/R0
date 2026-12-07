import { useDocumentTitle as useTitle } from "@r0/web-kit";

export { useStreamedText } from "./useStreamedText.ts";
export { dueLabel, formatDate, formatShortDate, pad } from "@r0/web-kit";

/** 페이지마다 고유한 제목: "제목 · R0 사서 콘솔" */
export function useDocumentTitle(title: string) {
  useTitle(title, "R0 사서 콘솔");
}
