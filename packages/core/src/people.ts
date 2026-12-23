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

// 공개 비밀번호라 운영 DB에는 시드를 넣지 않습니다(서버는 R0_DEMO일 때만).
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

// 이용자 열과 대출·연체 수. $1에 지금 시각을 넣어 연체를 셉니다.
const PATRON_COLUMNS = `p.id, p.card_no as "cardNo", p.name, p.email, p.role, p.status,
  p.suspended_until as "suspendedUntil", p.created_at as "createdAt",
  (select count(*) from loans l where l.patron_id = p.id and l.returned_at is null) as "activeLoans",
  (select count(*) from loans l where l.patron_id = p.id and l.returned_at is null and l.due_at < $1) as "overdueLoans"`;

export function createPeople(ctx: Ctx) {
  const { db } = ctx;

  // 확인된 사용자로 토큰을 만들어 세션(토큰·만료·사용자)으로 돌려줍니다.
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

  // column은 정해진 세 값만 받는 타입이라 SQL에 직접 넣어도 안전합니다(값은 늘 $1 자리표시자로 넘김 → SQL 주입 방지).
  async function findBy(column: "card_no" | "email" | "id", value: string, role?: Role) {
    return one(
      db,
      authRowSchema,
      `select id, name, role, card_no as "cardNo", password_hash as "passwordHash" from patrons
       where ${column} = $1 ${role ? "and role = $2" : ""}`,
      role ? [value, role] : [value],
    );
  }

  // 이용증이 없는지 비밀번호가 틀렸는지 구별하지 않는 같은 문구(어느 이용증이 있는지 알려 주지 않기 위함)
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
    // 이메일은 소문자로 저장해 대소문자와 관계없이 찾습니다.
    const user = await findBy("email", email.toLowerCase(), "librarian");
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new DomainError("unauthorized", "이메일이나 비밀번호가 맞지 않습니다.");
    }
    return session(user);
  }

  /** 공개 데모의 '사서로 둘러보기'·'이용자로 둘러보기'. 데모 모드에서만 열린다. */
  async function loginDemo(input: unknown): Promise<Session> {
    // 데모 모드가 아니면 막습니다(운영 서버에서 공개 비밀번호로 들어오지 못하게).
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

  // 앱 로그인 1단계: 이용증·비밀번호를 확인하고, PKCE challenge와 함께 5분짜리 일회용 코드를 저장합니다.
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
    // 같은 입력을 이용자 로그인 스키마로 한 번 더 확인합니다(이용증 8자리·비밀번호 4~6자리).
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

  // 앱 로그인 2단계: 코드와 원래 비밀값(verifier)을 받아 토큰으로 바꿉니다.
  async function exchange(input: unknown): Promise<Session> {
    const { code, verifier, redirectUri } = parseInput(
      z.object({
        code: z.string(),
        verifier: z.string().check(z.minLength(43), z.maxLength(128)),
        redirectUri: z.string(),
      }),
      input,
    );
    // delete … returning: 코드를 읽는 동시에 지워 한 번만 쓰이게 합니다(같은 코드로 두 번 바꾸기 방지).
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
    // 만료됐거나, 처음과 다른 주소로 바꾸려 하면 거절
    if (!row || row.expiresAt < ctx.now() || row.redirectUri !== redirectUri) {
      throw new DomainError(
        "unauthorized",
        "로그인 코드가 만료되었거나 맞지 않습니다. 다시 로그인하세요.",
      );
    }
    // verifier의 해시가 저장한 challenge와 같아야 처음 로그인을 시작한 그 앱입니다.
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
      // $1은 연체 계산용 지금 시각, $2는 사용자 id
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
      // 이름·이용증·이메일의 일부로 찾습니다(ilike: 대소문자 무시). 검색어도 자리표시자로 넘깁니다.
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

  // 푸시 알림용 기기 토큰 등록. 같은 토큰이 오면(on conflict) 새로 넣지 않고 주인·플랫폼만 바꿉니다.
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

  // 로그아웃할 때 그 기기의 등록을 지웁니다. 남의 토큰이면 아무것도 지우지 않고 같은 답을 줘 존재 여부를 알리지 않습니다.
  async function unregisterDevice(actor: Actor, input: unknown): Promise<{ ok: true }> {
    const { token } = parseInput(
      z.object({ token: z.string().check(z.minLength(10), z.maxLength(4096)) }),
      input,
    );
    await db.query("delete from devices where token = $1 and patron_id = $2", [token, actor.id]);
    return { ok: true };
  }

  // 알림을 보낼 이용자의 기기. 경로 표에는 올리지 않고 서버 안에서만 씁니다.
  async function listDevices(patronId: string): Promise<{ token: string }[]> {
    return many(
      db,
      z.object({ token: z.string() }),
      "select token from devices where patron_id = $1 order by created_at",
      [patronId],
    );
  }

  // 푸시 서비스가 더는 없다고 알려 준 기기를 지웁니다.
  async function removeDevice(token: string): Promise<void> {
    await db.query("delete from devices where token = $1", [token]);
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
    unregisterDevice,
    listDevices,
    removeDevice,
  };
}
