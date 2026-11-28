// Rasterizes the vector icon sources (scripts/*.svg) into the PNG icons that
// the PWA manifest + Apple touch icon reference in public/. Renders at high
// resolution then downsamples for crisp edges (supersampling).
//
//   node scripts/build-icons.mjs
//
// sharp is a declared devDependency because this script is its only consumer in
// the project; Astro's own uses of it are internal.

import sharp from "sharp";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, "..", "public");

const mark = readFileSync(join(here, "icon.svg"));
const maskable = readFileSync(join(here, "icon-maskable.svg"));

async function emit(buffer, size, file) {
  const dest = join(pub, file);
  await sharp(buffer, { density: 300 })
    .resize(size, size, { fit: "inside" })
    .png({ compressionLevel: 9 })
    .toFile(dest);
  console.log(`  ${file}  (${size}x${size})`);
}

console.log("Building PWA icons…");
await emit(mark, 512, "icon-512.png");
await emit(mark, 192, "icon-192.png");
await emit(maskable, 512, "icon-maskable-512.png");
console.log("Done.");
