import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { readEnv } from "./env.ts";
import { createMailer } from "./mail.ts";
import { createStorage } from "./storage.ts";

const notice = {
  patronId: "patron-01",
  patronName: "이하늘",
  email: "reader01@r0.example",
  title: "채식주의자",
  readyUntil: new Date("2026-12-01T00:00:00Z"),
};

describe("메일 알림", () => {
  it("SMTP가 없으면 보내지 않고 로그에만 남긴다", async () => {
    const logs: string[] = [];
    await createMailer(readEnv({}), (m) => logs.push(m)).reservationReady(notice);
    expect(logs).toEqual(["메일(보내지 않음): reader01@r0.example · 채식주의자"]);
  });

  it("SMTP에 닿지 않으면 예외 없이 실패를 로그에 남긴다", async () => {
    const logs: string[] = [];
    const env = readEnv({ SMTP_URL: "smtp://127.0.0.1:9" });
    await createMailer(env, (m) => logs.push(m)).reservationReady(notice);
    expect(logs[0]).toMatch(/^메일을 보내지 못했습니다: /);
  });
});

describe("업로드 저장소", () => {
  it("S3 설정이 없으면 로컬 폴더에 저장한다", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "r0-store-"));
    const storage = createStorage(readEnv({ UPLOAD_DIR: dir }), () => undefined);
    expect(storage.kind).toBe("local");
    expect(await storage.put("covers/a.webp", Buffer.from("x"), "image/webp")).toBe(
      "/uploads/covers/a.webp",
    );
    expect(await readFile(path.join(dir, "covers/a.webp"), "utf8")).toBe("x");
  });

  it("S3에 올리지 못하면 로컬로 대신하고 로그에 남긴다", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "r0-store-"));
    const logs: string[] = [];
    const storage = createStorage(
      readEnv({
        UPLOAD_DIR: dir,
        S3_BUCKET: "b",
        S3_ACCESS_KEY_ID: "k",
        S3_SECRET_ACCESS_KEY: "s",
        S3_ENDPOINT: "http://127.0.0.1:9",
        S3_PUBLIC_URL: "https://cdn.test/",
      }),
      (m) => logs.push(m),
    );
    expect(storage.kind).toBe("s3");
    expect(await storage.put("chat/b.webp", Buffer.from("y"), "image/webp")).toBe(
      "/uploads/chat/b.webp",
    );
    expect(logs[0]).toMatch(/^S3에 올리지 못해 로컬에 저장합니다/);
  });
});
