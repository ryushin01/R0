// 앱 로그인 화면(flutter_web_auth_2가 여는 페이지). 이용증 번호와 비밀번호를 확인하고
// r0app://auth?code=…&state=… 로 돌려보낸다. 토큰은 앱이 /api/auth/token에서 PKCE로 바꾼다.
import type { Library } from "@r0/core";
import { DomainError } from "@r0/core";
import type { FastifyInstance } from "fastify";
import * as z from "zod/mini";

const querySchema = z.object({
  redirect_uri: z
    .string()
    .check(z.regex(/^r0app:\/\/auth|^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//)),
  code_challenge: z.string().check(z.regex(/^[A-Za-z0-9_-]{43}$/)),
  code_challenge_method: z.literal("S256"),
  state: z.string().check(z.maxLength(200)),
});

const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );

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
  app.get("/oauth/authorize", async (req, reply) => {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success)
      return reply
        .code(400)
        .type("text/plain; charset=utf-8")
        .send("로그인 요청 값이 맞지 않습니다.");
    return reply.type("text/html; charset=utf-8").send(page(parsed.data));
  });

  // 비밀번호(숫자 4~6자리)를 받는 곳이라 /api/auth와 같게 1분에 20번으로 묶는다.
  const limited = { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } };
  app.post("/oauth/authorize", limited, async (req, reply) => {
    const body = z.object({ cardNo: z.string(), pin: z.string() }).safeParse(req.body);
    const fields = querySchema.safeParse(req.body);
    if (!fields.success || !body.success) {
      return reply
        .code(400)
        .type("text/plain; charset=utf-8")
        .send("로그인 요청 값이 맞지 않습니다.");
    }
    try {
      const { code } = await lib.people.authorize({
        ...body.data,
        challenge: fields.data.code_challenge,
        redirectUri: fields.data.redirect_uri,
      });
      const target = new URL(fields.data.redirect_uri);
      target.searchParams.set("code", code);
      target.searchParams.set("state", fields.data.state);
      return reply.redirect(target.toString(), 302);
    } catch (error) {
      const message = error instanceof DomainError ? error.message : "로그인하지 못했습니다.";
      return reply.code(401).type("text/html; charset=utf-8").send(page(fields.data, message));
    }
  });
}
