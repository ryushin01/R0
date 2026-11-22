// 메일 알림(예약 도착). SMTP_URL이 없으면 보내지 않고 내용만 로그에 남긴다.
import type { ReservationReadyNotice } from "@r0/core";
import nodemailer from "nodemailer";

import type { Env } from "./env.ts";

export function createMailer(env: Env, log: (msg: string) => void) {
  const transport = env.SMTP_URL
    ? nodemailer.createTransport(env.SMTP_URL)
    : nodemailer.createTransport({ jsonTransport: true });
  return {
    async reservationReady(notice: ReservationReadyNotice) {
      const until = notice.readyUntil.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
      try {
        await transport.sendMail({
          from: env.MAIL_FROM,
          to: notice.email,
          subject: `[R0] 예약하신 「${notice.title}」이 도착했습니다`,
          text: `${notice.patronName}님, 예약하신 「${notice.title}」을 ${until}까지 대출 데스크에 보관합니다.`,
        });
        if (!env.SMTP_URL) log(`메일(보내지 않음): ${notice.email} · ${notice.title}`);
      } catch (error) {
        log(`메일을 보내지 못했습니다: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  };
}
