import * as z from "zod/mini";

// 주소 기록(history)의 state는 바깥에서 바뀔 수 있는 값이라 모양을 확인하고 쓴다.
const stateSchema = z.object({ from: z.string() });

/** 로그인한 뒤 돌아갈 화면. 보호된 화면에서 넘어왔으면 그 화면, 아니면 대시보드 */
export function loginTarget(state: unknown): string {
  const parsed = stateSchema.safeParse(state);
  if (!parsed.success) return "/";
  const { from } = parsed.data;
  // 이 앱 안의 경로만 받는다(//로 시작하면 다른 사이트 주소가 된다).
  const inside = from.startsWith("/") && !from.startsWith("//") && !from.startsWith("/login");
  return inside ? from : "/";
}
