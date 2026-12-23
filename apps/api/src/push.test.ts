// 시험용으로 만든 RSA 키와 가짜 fetch만 써서 실제 네트워크를 부르지 않습니다.
import { generateKeyPairSync } from "node:crypto";

import type { ReservationReadyNotice } from "@r0/core";
import { jwtVerify } from "jose";
import { describe, expect, it, vi } from "vitest";
import * as z from "zod/mini";

import { readEnv } from "./env.ts";
import { createPush, type DeviceStore } from "./push.ts";

const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const privateKey = keys.privateKey.export({ type: "pkcs8", format: "pem" }).toString();

const configured = {
  FCM_PROJECT_ID: "r0-test",
  FCM_CLIENT_EMAIL: "push@r0-test.iam.gserviceaccount.com",
  // .env에 적을 때처럼 줄바꿈을 글자 "\n"으로 둡니다.
  FCM_PRIVATE_KEY: privateKey.replace(/\n/g, "\\n"),
};

const notice: ReservationReadyNotice = {
  patronId: "patron-01",
  patronName: "이하늘",
  email: "reader01@r0.example",
  title: "채식주의자",
  readyUntil: new Date("2026-12-01T00:00:00Z"),
};

const bodySchema = z.object({
  message: z.object({
    fid: z.string(),
    notification: z.object({ title: z.string(), body: z.string() }),
  }),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const fcmError = (status: number, code: string, errorCode?: string) =>
  json({ error: { status: code, details: errorCode ? [{ errorCode }] : [] } }, status);

// 토큰 발급은 늘 성공하고, 발송 응답은 기기마다 respond가 정하는 가짜 서버
function fakeGoogle(respond: (target: string) => Response = () => json({ name: "ok" })) {
  const sent: { url: string; authorization: string | null; target: string; body: string }[] = [];
  const tokenRequests: string[] = [];
  const fetcher = vi.fn<typeof fetch>(async (input) => {
    if (!(input instanceof Request)) throw new Error("Request가 아닙니다");
    if (input.url === "https://oauth2.googleapis.com/token") {
      tokenRequests.push(await input.text());
      return json({ access_token: `access-${tokenRequests.length}`, expires_in: 3600 });
    }
    const { message } = bodySchema.parse(await input.json());
    sent.push({
      url: input.url,
      authorization: input.headers.get("authorization"),
      target: message.fid,
      body: message.notification.body,
    });
    return respond(message.fid);
  });
  return { fetcher, sent, tokenRequests };
}

function setup(
  options: {
    env?: Record<string, string>;
    targets?: string[];
    fetcher?: typeof fetch;
    now?: () => number;
  } = {},
) {
  const logs: string[] = [];
  const devices = {
    list: vi.fn<DeviceStore["list"]>(async () =>
      (options.targets ?? ["device-one"]).map((token) => ({ token })),
    ),
    remove: vi.fn<DeviceStore["remove"]>(async () => undefined),
  };
  const push = createPush({
    env: readEnv(options.env ?? configured),
    log: (m) => logs.push(m),
    devices,
    ...(options.fetcher ? { fetcher: options.fetcher } : {}),
    ...(options.now ? { now: options.now } : {}),
  });
  return { push, logs, devices };
}

describe("푸시 알림(FCM HTTP v1)", () => {
  it("서비스 계정으로 접근 토큰을 받아 모든 기기에 보낸다", async () => {
    const google = fakeGoogle();
    const { push, logs } = setup({
      targets: ["device-one", "device-two"],
      fetcher: google.fetcher,
    });

    await push.reservationReady(notice);

    const assertion = new URLSearchParams(google.tokenRequests[0]).get("assertion") ?? "";
    const { payload } = await jwtVerify(assertion, keys.publicKey, {
      issuer: configured.FCM_CLIENT_EMAIL,
      audience: "https://oauth2.googleapis.com/token",
    });
    expect(payload["scope"]).toBe("https://www.googleapis.com/auth/firebase.messaging");
    expect(google.sent.map((s) => s.target).sort()).toEqual(["device-one", "device-two"]);
    expect(google.sent[0]).toMatchObject({
      url: "https://fcm.googleapis.com/v1/projects/r0-test/messages:send",
      authorization: "Bearer access-1",
      body: "「채식주의자」을 2026. 12. 1.까지 대출 데스크에 보관합니다.",
    });
    expect(logs).toEqual([]);
  });

  it("접근 토큰은 만료가 가까워질 때까지 다시 쓴다", async () => {
    const google = fakeGoogle();
    let time = Date.parse("2026-12-23T00:00:00Z");
    const { push } = setup({ fetcher: google.fetcher, now: () => time });

    await push.reservationReady(notice);
    time += 30 * 60 * 1000;
    await push.reservationReady(notice);
    expect(google.tokenRequests).toHaveLength(1);
    time += 30 * 60 * 1000;
    await push.reservationReady(notice);
    expect(google.tokenRequests).toHaveLength(2);
    expect(google.sent.at(-1)?.authorization).toBe("Bearer access-2");
  });

  it("알림이 동시에 와도 접근 토큰은 한 번만 받는다", async () => {
    const google = fakeGoogle();
    const { push } = setup({ fetcher: google.fetcher });

    await Promise.all([push.reservationReady(notice), push.reservationReady(notice)]);

    expect(google.tokenRequests).toHaveLength(1);
    expect(google.sent).toHaveLength(2);
  });

  it.each([
    ["설정이 없으면", {}],
    ["설정이 일부만 있으면", { FCM_PROJECT_ID: "r0-test" }],
  ])("%s 보내지 않고 로그만 남긴다", async (_, env) => {
    const google = fakeGoogle();
    const { push, logs, devices } = setup({ env, fetcher: google.fetcher });

    await push.reservationReady(notice);

    expect(google.fetcher).not.toHaveBeenCalled();
    expect(devices.list).not.toHaveBeenCalled();
    expect(logs).toContain("푸시(보내지 않음): 채식주의자");
  });

  it("등록이 해제됐다는 기기만 지우고, 다른 기기 발송은 계속한다", async () => {
    const google = fakeGoogle((target) =>
      target === "device-gone" ? fcmError(404, "NOT_FOUND", "UNREGISTERED") : json({ name: "ok" }),
    );
    const { push, devices, logs } = setup({
      targets: ["device-gone", "device-live"],
      fetcher: google.fetcher,
    });

    await push.reservationReady(notice);

    expect(google.sent).toHaveLength(2);
    expect(devices.remove.mock.calls).toEqual([["device-gone"]]);
    expect(logs.join()).not.toContain("device-gone");
  });

  it.each([
    [400, "INVALID_ARGUMENT", "INVALID_ARGUMENT"],
    [401, "UNAUTHENTICATED", undefined],
    [403, "PERMISSION_DENIED", "SENDER_ID_MISMATCH"],
    [404, "NOT_FOUND", undefined],
    [429, "RESOURCE_EXHAUSTED", "QUOTA_EXCEEDED"],
    [503, "UNAVAILABLE", "UNAVAILABLE"],
  ])("FCM %i(%s)로는 기기를 지우지 않는다", async (status, code, errorCode) => {
    const google = fakeGoogle(() => fcmError(status, code, errorCode));
    const { push, devices, logs } = setup({ fetcher: google.fetcher });

    await push.reservationReady(notice);

    expect(devices.remove).not.toHaveBeenCalled();
    expect(logs).toEqual([`푸시를 보내지 못했습니다: FCM ${status} ${code}`]);
  });

  it("여러 기기 중 하나가 닿지 않아도 나머지는 보내고 예외를 내지 않는다", async () => {
    const google = fakeGoogle((target) => {
      if (target === "device-down") throw new TypeError("fetch failed");
      return json({ name: "ok" });
    });
    const { push, logs, devices } = setup({
      targets: ["device-down", "device-live"],
      fetcher: google.fetcher,
    });

    await expect(push.reservationReady(notice)).resolves.toBeUndefined();

    expect(google.sent).toHaveLength(2);
    expect(devices.remove).not.toHaveBeenCalled();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatch(/^푸시를 보내지 못했습니다: /);
  });

  it("접근 토큰을 받지 못하면 로그에 남기고, 다음 알림에서 다시 받는다", async () => {
    let calls = 0;
    const fetcher = vi.fn<typeof fetch>(async () => {
      calls += 1;
      return json({ error: "invalid_grant" }, 400);
    });
    const { push, logs, devices } = setup({ fetcher });

    await push.reservationReady(notice);
    await push.reservationReady(notice);

    expect(calls).toBe(2);
    expect(devices.remove).not.toHaveBeenCalled();
    expect(logs[0]).toBe("푸시를 보내지 못했습니다: 접근 토큰을 받지 못했습니다(400).");
    expect(logs.join()).not.toContain("PRIVATE KEY");
  });
});
