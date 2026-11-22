// 브랜드 자산 만들기: brand/logo-original.jpg(검은 바탕의 흰 리본 R)에서
// 투명 바탕 로고, 어두운 바탕 로고, 파비콘(ICO·PNG), 앱 아이콘을 만든다.
// 실행: pnpm --filter @r0/ui brand  (sharp 필요)
import { Buffer } from "node:buffer";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, "../../..");
const brand = path.resolve(here, "../brand");
const source = path.join(brand, "logo-original.jpg");
const BG = { r: 20, g: 20, b: 20 };

// 글자 영역(원본 3000×2530에서 잰 값)을 가운데 두고 정사각형으로 자른다.
const box = { left: 993, top: 555, right: 2330, bottom: 1939 };
function square(pad) {
  const size = Math.round(Math.max(box.right - box.left, box.bottom - box.top) * (1 + pad * 2));
  const cx = (box.left + box.right) / 2;
  const cy = (box.top + box.bottom) / 2;
  return {
    left: Math.round(cx - size / 2),
    top: Math.round(cy - size / 2),
    width: size,
    height: size,
  };
}

/** 검은 바탕을 걷어 내고(밝기 → 투명도) 흰 R만 남긴다. */
async function transparentMark(pad, size) {
  const { data, info } = await sharp(source)
    .extract(square(pad))
    .resize(size, size)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i += 1) {
    const l = data[i] ?? 0;
    const a = Math.max(0, Math.min(255, Math.round(((l - 24) / (235 - 24)) * 255)));
    // 리본의 회색 그림자를 살리되 너무 어두워지지 않게
    const v = Math.min(255, Math.round(150 + (l / 255) * 105));
    rgba[i * 4] = v;
    rgba[i * 4 + 1] = v;
    rgba[i * 4 + 2] = v;
    rgba[i * 4 + 3] = a;
  }
  return sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } });
}

async function darkSquare(pad, size) {
  return sharp(source).extract(square(pad)).resize(size, size).flatten({ background: BG });
}

/** PNG를 그대로 담는 ICO(16·32·48) */
async function ico(sizes) {
  const images = await Promise.all(
    sizes.map(async (s) => (await darkSquare(0.04, s)).png().toBuffer()),
  );
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((img, i) => {
    const s = sizes[i] ?? 0;
    const at = 6 + i * 16;
    header.writeUInt8(s >= 256 ? 0 : s, at);
    header.writeUInt8(s >= 256 ? 0 : s, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(img.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += img.length;
  });
  return Buffer.concat([header, ...images]);
}

await mkdir(brand, { recursive: true });
await (await transparentMark(0.06, 1024)).png().toFile(path.join(brand, "logo-mark.png"));
await (
  await transparentMark(0.04, 256)
)
  .webp({ quality: 90, alphaQuality: 100 })
  .toFile(path.join(brand, "logo-mark-256.webp"));
await (await darkSquare(0.12, 1024)).png().toFile(path.join(brand, "logo-dark.png"));

for (const app of ["apps/search/public", "apps/admin/public"]) {
  const out = path.join(root, app);
  await mkdir(out, { recursive: true });
  await writeFile(path.join(out, "favicon.ico"), await ico([16, 32, 48]));
  await (await darkSquare(0.08, 512)).png().toFile(path.join(out, "icon-512.png"));
  await (await darkSquare(0.08, 192)).png().toFile(path.join(out, "icon-192.png"));
  await (await darkSquare(0.1, 180)).png().toFile(path.join(out, "apple-touch-icon.png"));
}

// Flutter 앱(웹 아이콘·파비콘·앱 안 로고)
const mobile = path.join(root, "apps/mobile");
await mkdir(path.join(mobile, "web/icons"), { recursive: true });
await mkdir(path.join(mobile, "assets/brand"), { recursive: true });
await (await darkSquare(0.04, 32)).png().toFile(path.join(mobile, "web/favicon.png"));
for (const s of [192, 512]) {
  await (await darkSquare(0.08, s)).png().toFile(path.join(mobile, `web/icons/Icon-${s}.png`));
  // 마스크 아이콘은 가장자리가 잘리므로 여백을 더 둔다.
  await (
    await darkSquare(0.28, s)
  )
    .png()
    .toFile(path.join(mobile, `web/icons/Icon-maskable-${s}.png`));
}
await (
  await transparentMark(0.06, 512)
)
  .png()
  .toFile(path.join(mobile, "assets/brand/logo-mark.png"));
await (await darkSquare(0.12, 1024)).png().toFile(path.join(mobile, "assets/brand/app-icon.png"));
// 안드로이드 런처 아이콘·스플래시
const res = path.join(mobile, "android/app/src/main/res");
const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, s] of Object.entries(densities)) {
  await (await darkSquare(0.1, s)).png().toFile(path.join(res, `mipmap-${d}/ic_launcher.png`));
  await (
    await transparentMark(0.06, s * 2)
  )
    .png()
    .toFile(path.join(res, `mipmap-${d}/launch_image.png`));
}
// iOS 앱 아이콘(알파 없는 정사각형)과 스플래시 그림
const iconset = path.join(mobile, "ios/Runner/Assets.xcassets/AppIcon.appiconset");
const iosIcons = {
  "20x20@1x": 20,
  "20x20@2x": 40,
  "20x20@3x": 60,
  "29x29@1x": 29,
  "29x29@2x": 58,
  "29x29@3x": 87,
  "40x40@1x": 40,
  "40x40@2x": 80,
  "40x40@3x": 120,
  "60x60@2x": 120,
  "60x60@3x": 180,
  "76x76@1x": 76,
  "76x76@2x": 152,
  "83.5x83.5@2x": 167,
  "1024x1024@1x": 1024,
};
for (const [name, s] of Object.entries(iosIcons)) {
  await (
    await darkSquare(0.1, s)
  )
    .removeAlpha()
    .png()
    .toFile(path.join(iconset, `Icon-App-${name}.png`));
}
const launch = path.join(mobile, "ios/Runner/Assets.xcassets/LaunchImage.imageset");
for (const [suffix, s] of [
  ["", 168],
  ["@2x", 336],
  ["@3x", 504],
]) {
  await (
    await transparentMark(0.06, s)
  )
    .png()
    .toFile(path.join(launch, `LaunchImage${suffix}.png`));
}
console.info("브랜드 자산을 만들었습니다.");
