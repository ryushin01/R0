// [파일 설명] 메일 알림(예약한 책 도착). SMTP_URL이 없으면 보내지 않고 내용만 로그에 남깁니다.
import type { ReservationReadyNotice } from "@r0/core";
import nodemailer from "nodemailer";

import type { Env } from "./env.ts";

export function createMailer(env: Env, log: (msg: string) => void) {
  // SMTP가 없으면 jsonTransport(메일을 JSON으로 만들기만 하고 보내지 않는 가짜 전송)를 씁니다.
  const transport = env.SMTP_URL
    ? nodemailer.createTransport(env.SMTP_URL)
    : nodemailer.createTransport({ jsonTransport: true });
  return {
    async reservationReady(notice: ReservationReadyNotice) {
      // 보관 기한을 한국 날짜로
      const until = notice.readyUntil.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
      try {
        await transport.sendMail({
          from: env.MAIL_FROM,
          to: notice.email,
          subject: `[R0] 예약하신 「${notice.title}」이 도착했습니다`,
          text: `${notice.patronName}님, 예약하신 「${notice.title}」을 ${until}까지 대출 데스크에 보관합니다.`,
        });
        if (!env.SMTP_URL) log(`메일(보내지 않음): ${notice.email} · ${notice.title}`);
        // 메일 실패가 예약 처리 자체를 실패시키지 않게 로그만 남깁니다.
      } catch (error) {
        log(`메일을 보내지 못했습니다: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  };
}
