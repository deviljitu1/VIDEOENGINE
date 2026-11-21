import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const check = process.argv[2] === '--check';
const propsFile = check ? null : process.argv[2];
if (!check && !propsFile) throw new Error('Usage: npm run render -- jobs/<slug>/props.json [output.mp4]');
const inputProps = propsFile ? JSON.parse(readFileSync(propsFile, 'utf8').replace(/^\uFEFF/, '')) : {};
if (!check && (!Array.isArray(inputProps.scenes) || !inputProps.scenes.length)) throw new Error('No scenes. Wait for a real brief; do not render an empty production.');
if (!check) {
  if (!['landscape', 'portrait', 'square'].includes(inputProps.profile) || !Number.isInteger(inputProps.fps) || inputProps.fps < 1 || inputProps.fps > 120) throw new Error('Invalid output profile or fps.');
  if (!Number.isFinite(inputProps.transitionSeconds) || inputProps.transitionSeconds < 0 || inputProps.scenes.some(s => !Number.isFinite(s.duration) || s.duration <= 0)) throw new Error('Invalid scene or transition duration.');
}
const output = path.resolve(process.argv[3] ?? (check ? 'out/diagnostics/render-check.mp4' : path.join(path.dirname(propsFile), 'outputs', `render-${Date.now()}.mp4`)));
if (existsSync(output)) throw new Error(`Output exists; choose another filename: ${output}`);
mkdirSync(path.dirname(output), { recursive: true });
// Build in out/ on E: (not the C: temp folder) and delete it afterwards; each bundle copies all of public/.
const bundleDir = path.resolve(`out/.bundles/render-${Date.now()}`);
process.on('exit', () => rmSync(bundleDir, { recursive: true, force: true }));
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts'), outDir: bundleDir });
const composition = await selectComposition({ serveUrl, id: check ? 'RenderCheck' : 'Production', inputProps });
await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', audioCodec: 'aac', audioBitrate: '192k', pixelFormat: 'yuv420p', colorSpace: 'bt709', imageFormat: 'png', crf: 18, concurrency: 2, outputLocation: output, overwrite: false });
writeFileSync(`${output}.metadata.json`, JSON.stringify({ id: composition.id, width: composition.width, height: composition.height, fps: composition.fps, durationInFrames: composition.durationInFrames, audioExpected: check || inputProps.audio.length > 0, propsFile, technicalTestOnly: check }, null, 2));
console.log(`Rendered: ${output}`);
