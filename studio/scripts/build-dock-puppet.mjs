// Builds Dock's animation layers from the approved artwork (src/characters/reference/dock-reference.webp).
// Output: public/characters/dock/
//   dock-full.png          cut-out exactly as drawn (transparent background, no title text)
//   dock-body.png          cut-out with the eyes and mouth painted out and the wings removed
//   dock-wing-left.png     left wing (with a feathered overlap band into the body)
//   dock-wing-right.png    right wing
//   dock-rig.json          canvas size and the points the animation uses
// Pure Node + ffmpeg; no network, no models. Re-run after replacing the reference image.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const SRC = 'src/characters/reference/dock-reference.webp';
const OUT = 'public/characters/dock';
const W = 1254;
const H = 940; // crop above the title text
mkdirSync(OUT, { recursive: true });

const run = (args, input) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 28, windowsHide: true });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
  return r.stdout;
};
const rgb = run(['-i', SRC, '-vf', `crop=${W}:${H}:0:0`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
if (rgb.length !== W * H * 3) throw new Error(`Unexpected image size: ${rgb.length}`);
const idx = (x, y) => y * W + x;
const R = (i) => rgb[i * 3], G = (i) => rgb[i * 3 + 1], B = (i) => rgb[i * 3 + 2];

// 1. Background: flood fill from the border over near-white, warm-grey pixels (the backdrop and the floor shadow).
// Around the goggles the off-white frames are close to the backdrop, so only near-pure backdrop counts there.
const GOGGLE_ZONE = { x0: 430, x1: 840, y0: 140, y1: 380 };
const bgLike = (i) => {
  const x = i % W, y = (i / W) | 0;
  if (x >= GOGGLE_ZONE.x0 && x <= GOGGLE_ZONE.x1 && y >= GOGGLE_ZONE.y0 && y <= GOGGLE_ZONE.y1) return R(i) >= 250 && G(i) >= 243 && B(i) >= 242 && G(i) >= B(i); // frames are pinkish (blue > green)
  // Below the legs only purple counts as Dock: the photo's contact shadows under the feet are removed.
  if (y >= 860) return !(B(i) > R(i) + 4);
  return R(i) >= B(i) && G(i) - B(i) < 7 && R(i) > 170;
};
const bg = new Uint8Array(W * H);
const stack = [];
for (let x = 0; x < W; x++) { stack.push(idx(x, 0), idx(x, H - 1)); }
for (let y = 0; y < H; y++) { stack.push(idx(0, y), idx(W - 1, y)); }
while (stack.length) {
  const i = stack.pop();
  if (bg[i] || !bgLike(i)) continue;
  bg[i] = 1;
  const x = i % W, y = (i / W) | 0;
  if (x > 0) stack.push(i - 1);
  if (x < W - 1) stack.push(i + 1);
  if (y > 0) stack.push(i - W);
  if (y < H - 1) stack.push(i + W);
}
// Alpha: erode one pixel (drops the light fringe), then soften the edge with a 3x3 average.
const fg = new Float32Array(W * H);
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const i = idx(x, y);
  fg[i] = bg[i] || bg[i - 1] || bg[i + 1] || bg[i - W] || bg[i + W] ? 0 : 1;
}
const alpha = new Float32Array(W * H);
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  let s = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += fg[idx(x + dx, y + dy)];
  alpha[idx(x, y)] = s / 9;
}

// 2. Face: paint out the eyes and mouth with a smooth (Laplace) fill from the surrounding cream, then add back the plush grain.
const col = [new Float32Array(W * H), new Float32Array(W * H), new Float32Array(W * H)];
for (let i = 0; i < W * H; i++) { col[0][i] = R(i); col[1][i] = G(i); col[2][i] = B(i); }
const FACE = {
  eyeLeft: { cx: 518, cy: 420, rx: 50, ry: 62 },
  eyeRight: { cx: 760, cy: 425, rx: 86, ry: 58 },
  mouth: { cx: 652, cy: 476, rx: 76, ry: 60 },
  winkCrease: { cx: 702, cy: 432, rx: 28, ry: 26 },
  mouthDimple: { cx: 722, cy: 447, rx: 30, ry: 26 },
};
// Grain sample: cream below the mouth, minus its local average.
const GX = 560, GY = 560, GS = 100, GR = 6;
const grain = [0, 1, 2].map((c) => {
  const g = new Float32Array(GS * GS);
  for (let y = 0; y < GS; y++) for (let x = 0; x < GS; x++) {
    let s = 0, n = 0;
    for (let dy = -GR; dy <= GR; dy++) for (let dx = -GR; dx <= GR; dx++) { s += col[c][idx(GX + x + dx, GY + y + dy)]; n++; }
    g[y * GS + x] = col[c][idx(GX + x, GY + y)] - s / n;
  }
  return g;
});
for (const { cx, cy, rx, ry } of Object.values(FACE)) {
  const inside = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const x0 = cx - rx - 1, x1 = cx + rx + 1, y0 = cy - ry - 1, y1 = cy + ry + 1;
  const pts = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) pts.push(idx(x, y));
  // Start from the boundary average, then relax.
  for (const c of [0, 1, 2]) {
    let s = 0, n = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!inside(x, y) && (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1))) { s += col[c][idx(x, y)]; n++; }
    for (const i of pts) col[c][i] = s / n;
    for (let it = 0; it < 2500; it++) for (const i of pts) col[c][i] = (col[c][i - 1] + col[c][i + 1] + col[c][i - W] + col[c][i + W]) / 4;
    for (const i of pts) { const x = i % W, y = (i / W) | 0; col[c][i] += grain[c][((y - y0) % GS) * GS + ((x - x0) % GS)]; }
  }
}

// 3. Wings: everything outside a cut line from the shoulder down to the belly side; mirrored for the right wing.
const BAND = 24;
const cutLeft = (y) => 395 + ((330 - 395) * (y - 330)) / (680 - 330); // x of the cut at row y (395 at y=330, 330 at y=680)
const CENTER = 627;
const leftWing = (x, y) => (y < 320 ? 0 : x < cutLeft(y) ? 1 : x < cutLeft(y) + BAND ? 1 - (x - cutLeft(y)) / BAND : 0);
const rightWing = (x, y) => leftWing(2 * CENTER - x, y);
const inBodyCut = (x, y) => y >= 320 && (x < cutLeft(y) || 2 * CENTER - x < cutLeft(y));

// 4. Write the layers.
const writePng = (file, rgbaFn) => {
  const buf = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    const [r, g, b, a] = rgbaFn(i, x, y);
    buf[i * 4] = Math.max(0, Math.min(255, Math.round(r)));
    buf[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(g)));
    buf[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(b)));
    buf[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
  }
  run(['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-frames:v', '1', path.join(OUT, file)], buf);
  console.log(`Wrote ${path.join(OUT, file)}`);
};
const clean = (i) => [col[0][i], col[1][i], col[2][i]];
writePng('dock-full.png', (i) => [R(i), G(i), B(i), alpha[i]]);
writePng('dock-clean.png', (i) => [...clean(i), alpha[i]]);
writePng('dock-body.png', (i, x, y) => [...clean(i), inBodyCut(x, y) ? 0 : alpha[i]]);
writePng('dock-wing-left.png', (i, x, y) => [...clean(i), alpha[i] * leftWing(x, y)]);
writePng('dock-wing-right.png', (i, x, y) => [...clean(i), alpha[i] * rightWing(x, y)]);

// Feet line: lowest opaque row.
let feet = 0;
for (let y = H - 1; y > 0 && !feet; y--) for (let x = 0; x < W; x++) if (alpha[idx(x, y)] > 0.5) { feet = y; break; }
let top = 0;
for (let y = 0; y < H && !top; y++) for (let x = 0; x < W; x++) if (alpha[idx(x, y)] > 0.5) { top = y; break; }
const rig = {
  source: SRC,
  width: W,
  height: H,
  feetY: feet,
  topY: top,
  centerX: CENTER,
  face: { eyeLeft: { x: 518, y: 420, rx: 37, ry: 52 }, eyeRight: { x: 763, y: 427, rx: 37, ry: 52 }, mouth: { x: 652, y: 446, w: 102, depth: 70 } },
  wingPivotLeft: { x: 336, y: 668 },
  wingPivotRight: { x: 2 * CENTER - 336, y: 668 },
};
writeFileSync(path.join(OUT, 'dock-rig.json'), JSON.stringify(rig, null, 2));
console.log(`Wrote ${path.join(OUT, 'dock-rig.json')}`, JSON.stringify({ feet, top }));
