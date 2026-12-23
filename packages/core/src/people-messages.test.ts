import { describe, expect, it } from "vitest";

import { DomainError } from "./errors.ts";
import { DEMO_ACCOUNTS } from "./people.ts";
import { createTestLibrary } from "./pglite.ts";

describe("이용자·사서 계정", () => {
  it("이용증·비밀번호로 로그인하고, 틀리면 같은 안내로 막는다", async () => {
    const { lib } = await createTestLibrary();
    const ok = await lib.people.loginPatron({
      cardNo: DEMO_ACCOUNTS.patron.cardNo,
      pin: DEMO_ACCOUNTS.patron.pin,
    });
    expect(ok.user.name).toBe(DEMO_ACCOUNTS.patron.name);
    await expect(
      lib.people.loginPatron({ cardNo: DEMO_ACCOUNTS.patron.cardNo, pin: "0000" }),
    ).rejects.toThrow("이용증 번호나 비밀번호가 맞지 않습니다.");
    await expect(
      lib.people.loginLibrarian({ email: "LIBRARIAN@r0.example", password: "wrong-password" }),
    ).rejects.toThrow("이메일이나 비밀번호가 맞지 않습니다.");
    const librarian = await lib.people.loginLibrarian({
      email: DEMO_ACCOUNTS.librarian.email.toUpperCase(),
      password: DEMO_ACCOUNTS.librarian.password,
    });
    expect(librarian.user.role).toBe("librarian");
  });

  it("입력 형식이 틀리면 칸별 한국어 오류(400)", async () => {
    const { lib } = await createTestLibrary();
    const error = await lib.people.loginPatron({ cardNo: 1 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toMatchObject({ code: "bad_request" });
    if (!(error instanceof DomainError)) throw new Error("DomainError가 아닙니다");
    const messages = Object.values(error.fields ?? {});
    expect(messages.length).toBeGreaterThan(0);
    expect(messages.every((m) => /[가-힣]/.test(m))).toBe(true);
  });

  it("이용자 찾기·조회·정지 해제·기기 등록", async () => {
    const { lib } = await createTestLibrary();
    const all = await lib.people.listPatrons();
    expect(all.length).toBeGreaterThan(5);
    const found = await lib.people.listPatrons(DEMO_ACCOUNTS.patron.cardNo);
    expect(found.map((p) => p.cardNo)).toEqual([DEMO_ACCOUNTS.patron.cardNo]);
    const suspended = all.find((p) => p.status === "suspended") ?? all[0];
    if (!suspended) throw new Error("이용자 없음");
    const lifted = await lib.people.liftSuspension(suspended.id);
    expect(lifted.status).toBe("active");
    expect(lifted.suspendedUntil).toBeNull();
    await expect(lib.people.getPatron("nobody")).rejects.toThrow("이용자를 찾지 못했습니다.");
    const actor = { id: suspended.id, role: "patron" as const, name: suspended.name };
    expect((await lib.people.me(actor)).id).toBe(suspended.id);
    await expect(
      lib.people.registerDevice(actor, { token: "push-token-123", platform: "web" }),
    ).resolves.toEqual({ ok: true });
    await expect(
      lib.people.registerDevice(actor, { token: "short", platform: "web" }),
    ).rejects.toMatchObject({ code: "bad_request" });
    // 알림을 보낼 때 쓰는 기기 조회·삭제
    await expect(lib.people.listDevices(actor.id)).resolves.toEqual([{ token: "push-token-123" }]);
    await lib.people.removeDevice("push-token-123");
    await expect(lib.people.listDevices(actor.id)).resolves.toEqual([]);
  });
});

describe("로그아웃할 때 기기 등록 삭제", () => {
  it("본인 기기만 지우고, 남의 토큰을 지우는 요청은 무시한다", async () => {
    const { lib, router } = await createTestLibrary();
    const owner = await lib.people.loginDemo({ role: "patron" });
    const other = await lib.people.loginDemo({ role: "librarian" });
    const request = (method: string, token: string | null) =>
      router.handle({
        method,
        path: "/api/me/devices",
        query: new URLSearchParams(),
        body: { token: "device-token-1", platform: "android" },
        authorization: token && `Bearer ${token}`,
      });
    await request("POST", owner.token);

    expect((await request("DELETE", null)).status).toBe(401);
    expect((await request("DELETE", other.token)).status).toBe(200);
    await expect(lib.people.listDevices(owner.user.id)).resolves.toHaveLength(1);
    expect((await request("DELETE", owner.token)).status).toBe(200);
    await expect(lib.people.listDevices(owner.user.id)).resolves.toEqual([]);
  });
});

describe("사서 문의(대화)", () => {
  it("같은 시각에 잇달아 보내도 대화 목록의 마지막 글과 대화 순서가 보낸 순서를 따른다", async () => {
    // 시계를 멈춰 두면 보낸 시각이 모두 같다. 통계를 모으면 계획이 색인 탐색으로 바뀌어 동점 순서가 흔들렸다.
    const { lib, pg } = await createTestLibrary();
    const session = await lib.people.loginPatron({
      cardNo: DEMO_ACCOUNTS.patron.cardNo,
      pin: DEMO_ACCOUNTS.patron.pin,
    });
    const patron = { id: session.user.id, role: "patron" as const, name: session.user.name };
    const bodies = ["하나", "둘", "셋", "넷"];
    for (const body of bodies) await lib.messages.send(patron, { body });
    await pg.exec("analyze messages");

    const mine = (await lib.messages.threads()).find((t) => t.patronId === patron.id);
    expect(mine?.lastBody).toBe("넷");
    const list = await lib.messages.list(patron);
    expect(list.slice(-4).map((m) => m.body)).toEqual(bodies);
  });

  it("이용자가 보내면 사서 대화 목록에 안 읽음으로 붙고, 사서가 읽으면 사라진다", async () => {
    const { lib } = await createTestLibrary();
    const session = await lib.people.loginPatron({
      cardNo: DEMO_ACCOUNTS.patron.cardNo,
      pin: DEMO_ACCOUNTS.patron.pin,
    });
    const patron = { id: session.user.id, role: "patron" as const, name: session.user.name };
    const librarian = { id: "librarian", role: "librarian" as const, name: "서윤 사서" };

    const sent = await lib.messages.send(patron, { body: "낭독회 신청할게요" });
    expect(sent).toMatchObject({ sender: "patron", body: "낭독회 신청할게요" });
    const photo = await lib.messages.send(patron, { body: "", imageUrl: "/uploads/chat/a.webp" });
    expect(photo.imageUrl).toBe("/uploads/chat/a.webp");

    const threads = await lib.messages.threads();
    const mine = threads.find((t) => t.patronId === patron.id);
    expect(mine?.lastBody).toBe("사진");
    expect(mine?.unread).toBeGreaterThanOrEqual(2);

    await lib.messages.markRead(librarian, patron.id);
    const after = (await lib.messages.threads()).find((t) => t.patronId === patron.id);
    expect(after?.unread).toBe(0);

    const reply = await lib.messages.send(librarian, { body: "접수했습니다" }, patron.id);
    expect(reply.sender).toBe("librarian");
    const list = await lib.messages.list(patron);
    expect(list.at(-1)?.body).toBe("접수했습니다");
  });

  it("빈 메시지·잘못된 사진 주소·대상 없는 사서 메시지·없는 이용자를 막는다", async () => {
    const { lib } = await createTestLibrary();
    const patron = { id: "patron-01", role: "patron" as const, name: "이하늘" };
    const librarian = { id: "librarian", role: "librarian" as const, name: "서윤 사서" };
    await expect(lib.messages.send(patron, { body: "" })).rejects.toThrow(
      "보낼 내용을 입력하세요.",
    );
    await expect(
      lib.messages.send(patron, { body: "", imageUrl: "javascript:alert(1)" }),
    ).rejects.toThrow("사진 주소 형식이 맞지 않습니다.");
    await expect(lib.messages.send(librarian, { body: "안녕" })).rejects.toThrow(
      "대화할 이용자를 고르세요.",
    );
    await expect(lib.messages.send(librarian, { body: "안녕" }, "nobody")).rejects.toThrow(
      "대화할 이용자를 찾지 못했습니다.",
    );
  });
});
