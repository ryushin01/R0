// 입력 검증. 실패하면 칸별 오류 메시지를 담은 DomainError(400)를 던진다.
import type * as z from "zod/mini";

import { DomainError } from "./errors.ts";

export function parseInput<T>(schema: z.ZodMiniType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    // 오류 위치(path)를 "a.b"처럼 이어 칸 이름으로 씁니다. 칸이 아닌 전체 오류는 "_"
    const key = issue.path.map(String).join(".") || "_";
    // 한 칸에 오류가 여럿이면 첫 번째만 남깁니다.
    fields[key] ??= koreanMessage(issue);
  }
  // 전체 안내 문구는 첫 오류로
  const first = Object.values(fields)[0] ?? "입력값을 확인하세요.";
  throw new DomainError("bad_request", first, fields);
}

function koreanMessage(issue: z.core.$ZodIssue): string {
  // 스키마에 한국어 메시지를 적은 경우 그대로 쓴다.
  if (/[가-힣]/.test(issue.message)) return issue.message;
  switch (issue.code) {
    case "invalid_type":
      return "값의 형식이 맞지 않습니다.";
    case "too_small":
      return "값이 너무 작거나 짧습니다.";
    case "too_big":
      return "값이 너무 크거나 깁니다.";
    case "invalid_value":
      return "허용하지 않는 값입니다.";
    default:
      return "입력값을 확인하세요.";
  }
}
