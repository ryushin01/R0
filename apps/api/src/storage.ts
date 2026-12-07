// [파일 설명] 업로드(표지·대화 사진) 저장. S3 호환 저장소가 설정되어 있으면 그곳에, 아니거나 실패하면 로컬 폴더에 둡니다.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import type { Env } from "./env.ts";

// 저장소가 하는 일: 저장하고 공개 주소를 돌려줍니다.
export interface Storage {
  readonly kind: "s3" | "local";
  put(key: string, body: Buffer, contentType: string): Promise<string>;
}

// 로컬 폴더 저장. 주소는 서버가 /uploads/로 내려줍니다(app.ts).
export function localStorage(dir: string): Storage {
  return {
    kind: "local",
    async put(key, body) {
      const file = path.join(dir, key);
      // 하위 폴더(cover/·chat/)가 없으면 만듭니다.
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, body);
      return `/uploads/${key}`;
    },
  };
}

export function createStorage(env: Env, log: (msg: string) => void): Storage {
  const local = localStorage(path.resolve(env.UPLOAD_DIR));
  // S3 설정이 하나라도 빠지면 로컬
  if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) return local;
  const client = new S3Client({
    region: env.S3_REGION,
    // R2·MinIO 같은 S3 호환 저장소는 주소(endpoint)와 경로 방식 주소를 씁니다.
    ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT, forcePathStyle: true } : {}),
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
  });
  const bucket = env.S3_BUCKET;
  const publicBase = env.S3_PUBLIC_URL?.replace(/\/$/, "");
  return {
    kind: "s3",
    async put(key, body, contentType) {
      try {
        await client.send(
          new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }),
          // 8초 안에 끝나지 않으면 포기합니다.
          { abortSignal: AbortSignal.timeout(8000) },
        );
        return publicBase ? `${publicBase}/${key}` : `/uploads/${key}`;
        // S3에 실패해도 업로드 자체는 실패시키지 않고 로컬에 둡니다.
      } catch (error) {
        log(
          `S3에 올리지 못해 로컬에 저장합니다: ${error instanceof Error ? error.message : String(error)}`,
        );
        return local.put(key, body, contentType);
      }
    },
  };
}
