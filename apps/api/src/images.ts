// [파일 설명] 올린 그림을 sharp로 줄여 WebP로 바꿉니다(사진 속 위치 등 메타데이터는 빠짐).
import sharp from "sharp";

// 아주 큰 그림(4천만 화소 초과)은 메모리를 지키려고 거절하고, 휴대폰 사진의 회전 정보(EXIF)대로 돌린 뒤, 더 작은 그림은 키우지 않고 줄입니다.
export async function toWebp(input: Buffer, maxWidth: number): Promise<Buffer> {
  return sharp(input, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
}
