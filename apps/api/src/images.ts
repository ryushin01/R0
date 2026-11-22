// 올린 그림을 sharp로 줄여 WebP로 바꾼다(메타데이터 제거).
import sharp from "sharp";

export async function toWebp(input: Buffer, maxWidth: number): Promise<Buffer> {
  return sharp(input, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
}
