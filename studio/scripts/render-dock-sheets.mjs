// Renders Dock reference images to out/characters/: the model sheet and intro key frames.
// These PNGs double as image references for AI video tools (e.g. Higgsfield character consistency).
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const outDir = path.resolve('out/characters');
mkdirSync(outDir, { recursive: true });
// Build in out/ on E: (not the C: temp folder), without the 700+ MB of job media in public/, and delete it afterwards.
const bundleDir = path.resolve(`out/.bundles/dock-${Date.now()}`);
const emptyPublic = path.resolve('out/.bundles/empty-public');
mkdirSync(emptyPublic, { recursive: true });
cpSync(path.resolve('public/characters'), path.join(emptyPublic, 'characters'), { recursive: true });
process.on('exit', () => rmSync(bundleDir, { recursive: true, force: true }));
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts'), outDir: bundleDir, publicDir: emptyPublic });
const jobs = [
  { id: 'DockSheet', file: 'dock-sheet.png', frame: 0 },
  { id: 'DockIntro', file: 'dock-intro-wave.png', frame: 90 },
  { id: 'DockIntro', file: 'dock-intro-wink.png', frame: 150 },
];
for (const job of jobs) {
  const composition = await selectComposition({ serveUrl, id: job.id });
  const output = path.join(outDir, job.file);
  await renderStill({ composition, serveUrl, output, frame: job.frame, imageFormat: 'png', overwrite: true });
  console.log(`Rendered ${output}`);
}
