// 비밀번호 해시(PBKDF2, Web Crypto)와 접근 토큰(JWT, jose). Node와 브라우저 데모에서 모두 돈다.
import { type TokenClaims, tokenClaimsSchema } from "@r0/domain";
import { jwtVerify, SignJWT } from "jose";

// 반복 횟수: 높을수록 무차별 대입이 느려집니다(한 번 확인에 수십 ms가 걸리도록 고른 값).
const ITERATIONS = 120_000;
const encoder = new TextEncoder();

// base64url: URL·토큰에 그대로 넣을 수 있게 +·/를 -·_로 바꾸고 끝의 = 채움을 뺀 base64
function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// PBKDF2: 비밀번호와 소금(salt)을 여러 번 해시해 256비트 키를 만듭니다. 소금 덕분에 같은 비밀번호라도 사람마다 저장값이 다릅니다.
async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

/** 저장 형식: pbkdf2$반복횟수$소금$해시 */
export async function hashPassword(password: string, iterations = ITERATIONS): Promise<string> {
  // 사람마다 새 무작위 소금 16바이트
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, iterations);
  // 반복 횟수·소금을 함께 저장해, 나중에 횟수를 올려도 예전 해시를 확인할 수 있습니다.
  return `pbkdf2$${iterations}$${toBase64Url(salt)}$${toBase64Url(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  // 저장값을 $로 나눠 형식·횟수·소금·해시를 꺼냅니다.
  const [scheme, iter, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2" || !iter || !salt || !hash) return false;
  const actual = await derive(password, fromBase64Url(salt), Number(iter));
  const expected = fromBase64Url(hash);
  if (actual.length !== expected.length) return false;
  // 모든 바이트를 끝까지 비교해(XOR을 모아 OR) 어디서 달라졌는지 시간 차로 드러나지 않게 합니다(타이밍 공격 방지).
  let diff = 0;
  for (let i = 0; i < actual.length; i += 1) diff |= (actual[i] ?? 0) ^ (expected[i] ?? 0);
  return diff === 0;
}

export interface TokenIssuer {
  sign(claims: Omit<TokenClaims, "exp">): Promise<{ token: string; expiresAt: Date }>;
  verify(token: string): Promise<TokenClaims | null>;
}

/** HS256 토큰. 비밀값은 서버 환경 변수(JWT_SECRET)나 데모 전용 값을 받는다. */
export function createTokenIssuer(secret: string, ttlSeconds = 60 * 60 * 12): TokenIssuer {
  // HS256은 같은 비밀값으로 서명·검증하는 대칭 방식입니다.
  const key = encoder.encode(secret);
  return {
    async sign(claims) {
      const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
      // 토큰에 담는 값: 역할·이름(+ 사용자 id는 subject). 비밀번호 같은 민감 정보는 넣지 않습니다.
      const token = await new SignJWT({ role: claims.role, name: claims.name })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(claims.sub)
        .setIssuer("r0")
        .setIssuedAt()
        .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
        .sign(key);
      return { token, expiresAt };
    },
    async verify(token) {
      try {
        // 발급자·알고리즘을 정해 두어, 다른 곳에서 만든 토큰이나 "alg: none" 같은 위조를 받지 않습니다.
        const { payload } = await jwtVerify(token, key, { issuer: "r0", algorithms: ["HS256"] });
        // 서명이 맞아도 내용 모양을 스키마로 다시 확인합니다.
        const parsed = tokenClaimsSchema.safeParse(payload);
        return parsed.success ? parsed.data : null;
        // 만료·위조 등 어떤 실패든 "토큰 없음"(null)으로 다룹니다.
      } catch {
        return null;
      }
    },
  };
}

/** PKCE(S256): code_verifier의 SHA-256을 base64url로 */
export async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

// 한 번 쓰는 무작위 값(로그인 코드 등)
export function randomToken(bytes = 24): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}
