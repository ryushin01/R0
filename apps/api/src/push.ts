// [파일 설명] 푸시 알림(예약한 책 도착). Firebase Cloud Messaging HTTP v1을 서비스 계정 JWT(jose)로 직접 부릅니다.
// FCM_PROJECT_ID·FCM_CLIENT_EMAIL·FCM_PRIVATE_KEY가 모두 있을 때만 보내고, 없으면 로그만 남깁니다.
import type { ReservationReadyNotice } from "@r0/core";
import { importPKCS8, SignJWT } from "jose";
import ky from "ky";
import * as z from "zod/mini";

import type { Env } from "./env.ts";

// 서비스 계정의 접근 토큰을 받는 Google OAuth 주소와 FCM 발송에 필요한 권한 범위
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
// 바깥 응답을 기다릴 시간
const TIMEOUT_MS = 5000;

const tokenSchema = z.object({ access_token: z.string(), expires_in: z.number() });
// FCM 오류 응답: error.details 안의 errorCode로 원인을 가립니다.
const errorSchema = z.object({
  error: z.object({
    status: z.optional(z.string()),
    details: z.optional(z.array(z.looseObject({ errorCode: z.optional(z.string()) }))),
  }),
});

// 기기 목록을 읽고 지우는 일은 업무 로직(core)에 맡깁니다.
export interface DeviceStore {
  list(patronId: string): Promise<{ token: string }[]>;
  remove(token: string): Promise<void>;
}

export interface PushOptions {
  env: Env;
  log: (msg: string) => void;
  devices: DeviceStore;
  fetcher?: typeof fetch;
  // 시험에서 접근 토큰 만료를 확인할 수 있게 시계를 받습니다.
  now?: () => number;
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function createPush({ env, log, devices, fetcher, now = Date.now }: PushOptions) {
  const { FCM_PROJECT_ID: projectId, FCM_CLIENT_EMAIL: clientEmail } = env;
  // .env 한 줄에 적은 키는 줄바꿈이 글자 "\n"으로 오므로 실제 줄바꿈으로 바꿉니다.
  const privateKey = env.FCM_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const config =
    projectId && clientEmail && privateKey ? { projectId, clientEmail, privateKey } : null;
  // 셋 중 일부만 적으면 켜지지 않으므로 알려 줍니다.
  if (!config && (projectId || clientEmail || privateKey))
    log(
      "FCM 설정이 일부만 있어 푸시를 끕니다(FCM_PROJECT_ID·FCM_CLIENT_EMAIL·FCM_PRIVATE_KEY 모두 필요).",
    );

  // 상태 코드를 직접 보고 처리하므로 ky가 예외를 던지지 않게 하고, 다시 시도하지 않습니다.
  const http = ky.create({
    retry: 0,
    timeout: TIMEOUT_MS,
    throwHttpErrors: false,
    ...(fetcher ? { fetch: fetcher } : {}),
  });

  // 접근 토큰은 만료 1분 전까지 다시 씁니다. 동시에 여러 알림이 와도 한 번만 받도록 약속(Promise)을 담아 둡니다.
  let cached: Promise<{ value: string; expiresAt: number }> | null = null;

  async function requestToken(account: NonNullable<typeof config>) {
    const key = await importPKCS8(account.privateKey, "RS256");
    const issuedAt = Math.floor(now() / 1000);
    const assertion = await new SignJWT({ scope: SCOPE })
      .setProtectedHeader({ alg: "RS256", typ: "JWT" })
      .setIssuer(account.clientEmail)
      .setAudience(TOKEN_URL)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + 3600)
      .sign(key);
    const res = await http.post(TOKEN_URL, {
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
    });
    // 본문을 읽지 못해도 본문 내용(비밀값)이 오류 메시지에 섞이지 않게 null로 둡니다.
    const parsed = tokenSchema.safeParse(await res.json().catch(() => null));
    if (!res.ok || !parsed.success) throw new Error(`접근 토큰을 받지 못했습니다(${res.status}).`);
    return { value: parsed.data.access_token, expiresAt: now() + parsed.data.expires_in * 1000 };
  }

  async function accessToken(account: NonNullable<typeof config>): Promise<string> {
    const pending = cached;
    if (pending) {
      const current = await pending.catch(() => null);
      if (current && current.expiresAt - 60_000 > now()) return current.value;
    }
    // 기다리는 동안 다른 알림이 먼저 새로 받기 시작했으면 그것을 함께 씁니다.
    const next = cached && cached !== pending ? cached : requestToken(account);
    cached = next;
    return (await next).value;
  }

  async function send(
    account: NonNullable<typeof config>,
    bearer: string,
    target: string,
    notification: { title: string; body: string },
  ) {
    try {
      const res = await http.post(
        `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.projectId)}/messages:send`,
        {
          headers: { authorization: `Bearer ${bearer}` },
          // 앱의 register()가 주는 값은 Firebase 설치 ID(FID)라 fid 칸에 담습니다.
          json: { message: { fid: target, notification } },
        },
      );
      if (res.ok) return;
      // 토큰이 거절되면 다음 알림에서 새로 받습니다.
      if (res.status === 401) cached = null;
      const parsed = errorSchema.safeParse(await res.json().catch(() => null));
      const error = parsed.success ? parsed.data.error : undefined;
      // 앱을 지웠거나 등록이 풀린 기기만 지웁니다. 권한·한도·일시 오류로는 지우지 않습니다.
      if (res.status === 404 && error?.details?.some((d) => d.errorCode === "UNREGISTERED")) {
        await devices.remove(target);
        log("등록이 해제된 기기를 지웠습니다.");
        return;
      }
      log(`푸시를 보내지 못했습니다: FCM ${res.status} ${error?.status ?? ""}`.trim());
    } catch (error) {
      log(`푸시를 보내지 못했습니다: ${reason(error)}`);
    }
  }

  return {
    async reservationReady(notice: ReservationReadyNotice) {
      if (!config) {
        log(`푸시(보내지 않음): ${notice.title}`);
        return;
      }
      // 푸시 실패가 예약 처리나 메일을 실패시키지 않게 여기서 모두 잡습니다.
      try {
        const targets = await devices.list(notice.patronId);
        if (targets.length === 0) return;
        const bearer = await accessToken(config);
        const until = notice.readyUntil.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
        // 잠금 화면에 보일 수 있어 이용자 이름·이메일은 넣지 않습니다.
        const notification = {
          title: "[R0] 예약하신 책이 도착했습니다",
          body: `「${notice.title}」을 ${until}까지 대출 데스크에 보관합니다.`,
        };
        await Promise.all(targets.map((t) => send(config, bearer, t.token, notification)));
      } catch (error) {
        log(`푸시를 보내지 못했습니다: ${reason(error)}`);
      }
    },
  };
}
