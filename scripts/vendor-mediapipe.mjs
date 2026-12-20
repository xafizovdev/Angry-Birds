// Copies the MediaPipe Hands model + wasm assets from node_modules into
// public/mediapipe/ so the game serves them itself — no CDN, works offline.
// Runs automatically after `npm install` (see package.json "postinstall").
import { mkdirSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', '@mediapipe', 'hands');
const dst = join(root, 'public', 'mediapipe');

if (!existsSync(src)) {
  console.warn('[vendor-mediapipe] @mediapipe/hands not installed yet — skipping.');
  process.exit(0);
}

mkdirSync(dst, { recursive: true });
const skip = new Set(['index.d.ts', 'README.md', 'package.json']);
let n = 0;
for (const f of readdirSync(src)) {
  if (skip.has(f)) continue;
  copyFileSync(join(src, f), join(dst, f));
  n++;
}
console.log(`[vendor-mediapipe] copied ${n} files to public/mediapipe/`);
