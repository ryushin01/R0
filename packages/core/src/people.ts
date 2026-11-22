// 로그인(이용자·사서·데모·앱 OAuth+PKCE)과 이용자 관리.
import {
  demoLoginSchema,
  librarianLoginSchema,
  type Patron,
  patronLoginSchema,
  patronSchema,
  type Role,
  type Session,
} from "@r0/domain";
import * as z from "zod/mini";

import { pkceChallenge, randomToken, verifyPassword } from "./auth.ts";
import type { Actor, Ctx } from "./context.ts";
import { many, one } from "./db.ts";
import { DomainError } from "./errors.ts";
import { parseInput } from "./validate.ts";

/** 시드에 들어 있는 데모 계정. 공개 데모와 로컬 개발에서만 쓴다. */
export const DEMO_ACCOUNTS = {
  patron: { cardNo: "20260001", pin: "1234", name: "이하늘" },
  librarian: { email: "librarian@r0.example", password: "read-zero-demo", name: "서윤 사서" },
} as const;

const authRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(["patron", "librarian"]),
  cardNo: z.string(),
  passwordHash: z.string(),
});

const PATRON_COLUMNS = `p.id, p.card_no as "cardNo", p.name, p.email, p.role, p.status,
  p.suspended_until as "suspendedUntil", p.created_at as "createdAt",
  (select count(*) from loans l where l.patron_id = p.id and l.returned_at is null) as "activeLoans",
  (select count(*) from loans l where l.patron_id = p.id and l.returned_at is null and l.due_at < $1) as "overdueLoans"`;

export function createPeople(ctx: Ctx) {
  const { db } = ctx;

  async function session(user: z.infer<typeof authRowSchema>): Promise<Session> {
    const { token, expiresAt } = await ctx.tokens.sign({
      sub: user.id,
      role: user.role,
      name: user.name,
    });
    return {
      token,
      expiresAt: expiresAt.toISOString(),
      user: { id: user.id, name: user.name, role: user.role, cardNo: user.cardNo },
    };
  }

  async function findBy(column: "card_no" | "email" | "id", value: string, role?: Role) {
    return one(
      db,
      authRowSchema,
      `select id, name, role, card_no as "cardNo", password_hash as "passwordHash" from patrons
       where ${column} = $1 ${role ? "and role = $2" : ""}`,
      role ? [value, role] : [value],
    );
  }

  const WRONG = "이용증 번호나 비밀번호가 맞지 않습니다.";

  async function loginPatron(input: unknown): Promise<Session> {
    const { cardNo, pin } = parseInput(patronLoginSchema, input);
    const user = await findBy("card_no", cardNo, "patron");
    if (!user || !(await verifyPassword(pin, user.passwordHash)))
      throw new DomainError("unauthorized", WRONG);
    return session(user);
  }

  async function loginLibrarian(input: unknown): Promise<Session> {
    const { email, password } = parseInput(librarianLoginSchema, input);
    const user = await findBy("email", email.toLowerCase(), "librarian");
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new DomainError("unauthorized", "이메일이나 비밀번호가 맞지 않습니다.");
    }
    return session(user);
  }

  /** 공개 데모의 '사서로 둘러보기'·'이용자로 둘러보기'. 데모 모드에서만 열린다. */
  async function loginDemo(input: unknown): Promise<Session> {
    if (!ctx.demo)
      throw new DomainError("forbidden", "데모 입장은 데모 모드에서만 쓸 수 있습니다.");
    const { role } = parseInput(demoLoginSchema, input);
    const user =
      role === "patron"
        ? await findBy("card_no", DEMO_ACCOUNTS.patron.cardNo, "patron")
        : await findBy("email", DEMO_ACCOUNTS.librarian.email, "librarian");
    if (!user)
      throw new DomainError(
        "unavailable",
        "데모 계정이 시드에 없습니다. 데이터를 초기화해 주세요.",
      );
    return session(user);
  }

  /** 앱 로그인(flutter_web_auth_2): 도서관 로그인 화면에서 확인한 뒤 일회용 코드를 돌려준다. */
  async function authorize(input: {
    cardNo: string;
    pin: string;
    challenge: string;
    redirectUri: string;
  }) {
    const parsed = parseInput(
      z.object({
        cardNo: z.string(),
        pin: z.string(),
        challenge: z.string().check(z.regex(/^[A-Za-z0-9_-]{43}$/, "PKCE 값이 맞지 않습니다.")),
        redirectUri: z
          .string()
          .check(z.regex(/^r0app:\/\/auth|^https?:\/\//, "돌아갈 주소가 맞지 않습니다.")),
      }),
      input,
    );
    const { cardNo, pin } = parseInput(patronLoginSchema, parsed);
    const user = await findBy("card_no", cardNo, "patron");
    if (!user || !(await verifyPassword(pin, user.passwordHash)))
      throw new DomainError("unauthorized", WRONG);
    const code = randomToken();
    await db.query(
      "insert into auth_codes (code, patron_id, challenge, redirect_uri, expires_at) values ($1, $2, $3, $4, $5)",
      [
        code,
        user.id,
        parsed.challenge,
        parsed.redirectUri,
        new Date(ctx.now().getTime() + 5 * 60 * 1000),
      ],
    );
    return { code };
  }

  async function exchange(input: unknown): Promise<Session> {
    const { code, verifier, redirectUri } = parseInput(
      z.object({
        code: z.string(),
        verifier: z.string().check(z.minLength(43), z.maxLength(128)),
        redirectUri: z.string(),
      }),
      input,
    );
    const row = await one(
      db,
      z.object({
        patronId: z.string(),
        challenge: z.string(),
        redirectUri: z.string(),
        expiresAt: z.date(),
      }),
      `delete from auth_codes where code = $1
       returning patron_id as "patronId", challenge, redirect_uri as "redirectUri", expires_at as "expiresAt"`,
      [code],
    );
    if (!row || row.expiresAt < ctx.now() || row.redirectUri !== redirectUri) {
      throw new DomainError(
        "unauthorized",
        "로그인 코드가 만료되었거나 맞지 않습니다. 다시 로그인하세요.",
      );
    }
    if ((await pkceChallenge(verifier)) !== row.challenge) {
      throw new DomainError("unauthorized", "로그인 확인 값(PKCE)이 맞지 않습니다.");
    }
    const user = await findBy("id", row.patronId);
    if (!user) throw new DomainError("unauthorized", "이용자를 찾지 못했습니다.");
    return session(user);
  }

  async function me(actor: Actor): Promise<Patron> {
    const p = await one(
      db,
      patronSchema,
      `select ${PATRON_COLUMNS} from patrons p where p.id = $2`,
      [ctx.now(), actor.id],
    );
    if (!p) throw new DomainError("unauthorized", "다시 로그인하세요.");
    return p;
  }

  async function listPatrons(q?: string): Promise<Patron[]> {
    const params: unknown[] = [ctx.now()];
    let where = "where p.role = 'patron'";
    if (q?.trim()) {
      params.push(`%${q.trim()}%`);
      where += ` and (p.name ilike $2 or p.card_no ilike $2 or p.email ilike $2)`;
    }
    return many(
      db,
      patronSchema,
      `select ${PATRON_COLUMNS} from patrons p ${where} order by p.card_no`,
      params,
    );
  }

  async function getPatron(id: string): Promise<Patron> {
    const p = await one(
      db,
      patronSchema,
      `select ${PATRON_COLUMNS} from patrons p where p.id = $2`,
      [ctx.now(), id],
    );
    if (!p) throw new DomainError("not_found", "이용자를 찾지 못했습니다.");
    return p;
  }

  /** 정지 해제(사서 판단) */
  async function liftSuspension(id: string): Promise<Patron> {
    await db.query(
      "update patrons set status = 'active', suspended_until = null where id = $1 and role = 'patron'",
      [id],
    );
    return getPatron(id);
  }

  async function registerDevice(actor: Actor, input: unknown): Promise<{ ok: true }> {
    const { token, platform } = parseInput(
      z.object({
        token: z.string().check(z.minLength(10), z.maxLength(4096)),
        platform: z.enum(["android", "ios", "web"]),
      }),
      input,
    );
    await db.query(
      `insert into devices (token, patron_id, platform, created_at) values ($1, $2, $3, $4)
       on conflict (token) do update set patron_id = excluded.patron_id, platform = excluded.platform`,
      [token, actor.id, platform, ctx.now()],
    );
    return { ok: true };
  }

  return {
    loginPatron,
    loginLibrarian,
    loginDemo,
    authorize,
    exchange,
    me,
    listPatrons,
    getPatron,
    liftSuspension,
    registerDevice,
  };
}
