// 빌드 전에 next/font(구글 폰트) 로더를 보정한다.
// 구글 폰트가 가끔 확장자 없는 파일 주소(fonts.gstatic.com/l/font?kit=...)를 주면 Next.js 로더가
// "Cannot read properties of null (reading '1')"로 빌드를 멈춘다 (2026-12-06 Vercel 빌드 연속 실패).
// 확장자를 못 읽으면 woff2로 보고 계속 진행하게 한 줄만 바꾼다. 이미 바뀌었거나 Next가 고쳐졌으면 아무것도 안 한다.
import { createRequire } from "module";
import { readFileSync, writeFileSync } from "fs";

const require = createRequire(import.meta.url);
let file;
try {
  file = require.resolve("next/dist/compiled/@next/font/dist/google/loader.js");
} catch {
  console.log("[patch-next-font] loader not found, skipped");
  process.exit(0);
}
const before = "/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1]";
const after = '(/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl) || [null, "woff2"])[1]';
const src = readFileSync(file, "utf8");
if (src.includes(after)) {
  console.log("[patch-next-font] already patched");
} else if (src.includes(before)) {
  writeFileSync(file, src.replace(before, after));
  console.log("[patch-next-font] patched", file);
} else {
  console.log("[patch-next-font] pattern not found (Next.js changed?), skipped");
}
