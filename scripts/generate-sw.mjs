// Generates a production service worker (dist/sw.js) with a Workbox precache of
// everything Astro emitted into dist/, plus an offline navigation fallback.
//
// BASE_PATH is the same variable astro.config.mjs reads. Unset, the app is
// served from the root of its domain and the precached URLs need no prefix.
// Set (for example "/Keeparium" on a GitHub Pages project site), every URL is
// prefixed so the worker precaches what the browser actually requests.

import { generateSW } from 'workbox-build';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const swDest = resolve(dist, 'sw.js');
const base = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');

const { count, size, warnings } = await generateSW({
  swDest,
  globDirectory: dist,
  globFollow: true,
  // Only woff2 is matched: the page declares woff2 font files alone, and every
  // browser that supports a service worker also supports woff2.
  globPatterns: ['**/*.{js,mjs,css,html,svg,png,ico,webmanifest,woff2,json}'],
  modifyURLPrefix: { '': `${base}/` },
  cleanupOutdatedCaches: true,
  clientsClaim: true,
  skipWaiting: true,
  navigateFallback: `${base}/index.html`,
});

const kb = Math.max(1, Math.round(size / 1024));
console.log(`[sw] precached ${count} files (~${kb} KB) -> ${swDest}`);
for (const warning of warnings) console.warn(`[sw] warn: ${warning}`);
