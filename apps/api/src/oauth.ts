// [파일 설명] 앱 로그인 화면(앱의 flutter_web_auth_2가 여는 웹 페이지). 이용증 번호와 비밀번호를 확인하고
// r0app://auth?code=…&state=… 로 돌려보냅니다. 토큰은 앱이 /api/auth/token에서 PKCE로 바꿉니다.
// PKCE: 앱이 만든 비밀값의 해시(code_challenge)를 먼저 보내고, 코드를 토큰으로 바꿀 때 원래 비밀값을 보내 같은 앱인지 확인하는 방식입니다.
import type { Library } from "@r0/core";
import { DomainError } from "@r0/core";
import type { FastifyInstance } from "fastify";
import * as z from "zod/mini";

// 로그인 요청 값. 돌아갈 주소는 앱 주소(r0app://)나 개발용 localhost만 허용해, 코드가 다른 사이트로 새지 않게 합니다.
const querySchema = z.object({
  redirect_uri: z
    .string()
    .check(z.regex(/^r0app:\/\/auth|^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//)),
  // S256 해시를 base64url로 쓴 43자
  code_challenge: z.string().check(z.regex(/^[A-Za-z0-9_-]{43}$/)),
  code_challenge_method: z.literal("S256"),
  state: z.string().check(z.maxLength(200)),
});

// HTML에 넣을 값의 특수 문자를 바꿔 스크립트 주입(XSS)을 막습니다.
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );

// 로그인 페이지 HTML. 요청 값은 숨은 칸으로 다시 넣어 제출할 때 함께 돌아오게 합니다.
function page(fields: z.infer<typeof querySchema>, error?: string) {
  const hidden = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${k}" value="${escape(v)}">`)
    .join("");
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>R0 도서관 로그인</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050608;color:#c6f5ff;font:16px/1.6 system-ui,sans-serif}
main{width:min(360px,90vw)}h1{letter-spacing:.4em;font-weight:400;text-transform:uppercase;text-align:center}
label{display:block;margin-top:16px;font-size:13px;letter-spacing:.12em}
input{width:100%;box-sizing:border-box;margin-top:6px;padding:12px;background:#0d1117;border:1px solid #3c5a63;color:#eefcff;font-size:16px}
input:focus-visible,button:focus-visible{outline:2px solid #c6f5ff;outline-offset:2px}
button{margin-top:24px;width:100%;min-height:48px;background:transparent;border:1px solid #c6f5ff;color:#c6f5ff;letter-spacing:.3em;text-transform:uppercase;cursor:pointer}
p[role=alert]{color:#ffb4b4}</style></head><body><main>
<h1>R0</h1><p>도서관 앱에 이용증으로 로그인합니다.</p>
${error ? `<p role="alert" id="err">${escape(error)}</p>` : ""}
<form method="post" action="/oauth/authorize">${hidden}
<label for="cardNo">이용증 번호(숫자 8자리)</label>
<input id="cardNo" name="cardNo" inputmode="numeric" autocomplete="username" required ${error ? 'aria-invalid="true" aria-describedby="err"' : ""}>
<label for="pin">비밀번호</label>
<input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" required>
<button type="submit">로그인</button></form></main></body></html>`;
}

export function registerOAuth(app: FastifyInstance, lib: Library) {
  // 로그인 화면을 보여 줍니다. 요청 값이 틀리면 400
  app.get("/oauth/authorize", async (req, reply) => {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success)
      return reply
        .code(400)
        .type("text/plain; charset=utf-8")
        .send("로그인 요청 값이 맞지 않습니다.");
    return reply.type("text/html; charset=utf-8").send(page(parsed.data));
  });

  // 비밀번호(숫자 4~6자리)를 받는 곳이라 /api/auth와 같게 1분에 20번으로 묶습니다(무차별 대입 방지).
  const limited = { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } };
  app.post("/oauth/authorize", limited, async (req, reply) => {
    // 폼 본문에서 이용증·비밀번호와 숨은 칸(요청 값)을 따로 확인합니다.
    const body = z.object({ cardNo: z.string(), pin: z.string() }).safeParse(req.body);
    const fields = querySchema.safeParse(req.body);
    if (!fields.success || !body.success) {
      return reply
        .code(400)
        .type("text/plain; charset=utf-8")
        .send("로그인 요청 값이 맞지 않습니다.");
    }
    try {
      // 이용자를 확인하고 한 번만 쓸 수 있는 코드를 받습니다(challenge를 함께 저장).
      const { code } = await lib.people.authorize({
        ...body.data,
        challenge: fields.data.code_challenge,
        redirectUri: fields.data.redirect_uri,
      });
      // 앱 주소로 코드와 state를 붙여 돌려보냅니다. state는 앱이 보낸 값 그대로라 앱이 자기 요청의 응답인지 확인합니다.
      const target = new URL(fields.data.redirect_uri);
      target.searchParams.set("code", code);
      target.searchParams.set("state", fields.data.state);
      return reply.redirect(target.toString(), 302);
    } catch (error) {
      // 업무 오류(비밀번호 틀림 등)는 그 문구를, 그 밖의 오류는 일반 문구를 화면에 다시 보입니다.
      const message = error instanceof DomainError ? error.message : "로그인하지 못했습니다.";
      return reply.code(401).type("text/html; charset=utf-8").send(page(fields.data, message));
    }
  });
}
