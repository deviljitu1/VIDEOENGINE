// Renders a Dock story to MP4. Usage:
//   npm run dock:story                         -> the sample story
//   npm run dock:story -- story.json [out.mp4] -> your story (CharacterStoryProps JSON)
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith('--'));
const storyFile = positional.find((a) => a.toLowerCase().endsWith('.json'));
const outArg = positional.find((a) => a.toLowerCase().endsWith('.mp4'));
const unknown = positional.filter((a) => a !== storyFile && a !== outArg);
if (unknown.length) throw new Error(`Unrecognised argument(s): ${unknown.join(' ')}. Pass a .json story and/or a .mp4 output.`);
const story = storyFile ? JSON.parse(readFileSync(storyFile, 'utf8').replace(/^﻿/, '')) : null;
if (story && (!Array.isArray(story.scenes) || !story.scenes.length)) throw new Error('Story needs at least one scene.');
// Build in out/ on E: (not the C: temp folder), without the 700+ MB of job media in public/, and delete it afterwards.
const bundleDir = path.resolve(`out/.bundles/dock-${Date.now()}`);
// Only the audio files the story uses are copied into the bundle, not all of public/.
const storyPublic = path.resolve(`out/.bundles/public-${Date.now()}`);
mkdirSync(storyPublic, { recursive: true });
cpSync(path.resolve('public/characters'), path.join(storyPublic, 'characters'), { recursive: true });
for (const cue of story?.audio ?? []) {
  const from = path.resolve('public', cue.src);
  if (!existsSync(from)) throw new Error(`Audio not found: public/${cue.src}`);
  mkdirSync(path.dirname(path.join(storyPublic, cue.src)), { recursive: true });
  copyFileSync(from, path.join(storyPublic, cue.src));
}
process.on('exit', () => { rmSync(bundleDir, { recursive: true, force: true }); rmSync(storyPublic, { recursive: true, force: true }); });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts'), outDir: bundleDir, publicDir: storyPublic });
const base = await selectComposition({ serveUrl, id: 'DockStory' });
const inputProps = story ?? base.props;
const composition = await selectComposition({ serveUrl, id: 'DockStory', inputProps });
const output = path.resolve(outArg ?? `out/characters/dock-story-${Date.now()}.mp4`);
if (existsSync(output)) throw new Error(`Output exists: ${output}`);
mkdirSync(path.dirname(output), { recursive: true });
await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', audioCodec: 'aac', audioBitrate: '192k', pixelFormat: 'yuv420p', colorSpace: 'bt709', imageFormat: 'png', crf: 18, concurrency: 2, outputLocation: output });
console.log(`Rendered: ${output}`);
