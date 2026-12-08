// [파일 설명] 로그인한 뒤 돌아갈 화면 고르기. 보호된 화면에서 로그인으로 넘어왔으면 그 화면(주소의 검색 조건 포함)으로 돌려보냅니다.
// zod/mini: 값의 모양을 확인하는 작은 검증 도구(필요한 함수만 번들에 들어가 크기가 작음)
import * as z from "zod/mini";

// 주소 기록(history)의 state는 바깥에서 바뀔 수 있는 값이라 모양을 확인하고 씁니다. { from: 문자열 }만 받습니다.
const stateSchema = z.object({ from: z.string() });

// unknown을 받아 검증으로 좁힙니다. any와 달리 확인 없이 쓰면 TypeScript가 막습니다.
export function loginTarget(state: unknown): string {
  // safeParse: 틀린 모양이어도 예외를 던지지 않고 { success: false }를 돌려줍니다.
  const parsed = stateSchema.safeParse(state);
  if (!parsed.success) return "/";
  const { from } = parsed.data;
  // 이 앱 안의 경로만 받습니다. "//evil.com"처럼 //로 시작하면 다른 사이트 주소가 되어(열린 리디렉션 공격) 막고, 로그인 화면으로 되돌아가는 것도 막습니다.
  const inside = from.startsWith("/") && !from.startsWith("//") && !from.startsWith("/login");
  return inside ? from : "/";
}
