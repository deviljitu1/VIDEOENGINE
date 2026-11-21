// npm run analyse -- <video file | Instagram/YouTube URL of YOUR OWN post> [en|hi|auto]
// A URL is first downloaded with yt-dlp into incoming/. Only download your own posts or ones you have
// permission to use; Instagram's terms forbid scraping. No login or cookies are used.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const studio = fileURLToPath(new URL('..', import.meta.url));
const bin = path.join(studio, '.venv-analysis', 'Scripts');
const python = path.join(bin, process.platform === 'win32' ? 'python.exe' : 'python');
if (!existsSync(python)) throw new Error('Analysis environment missing: studio/.venv-analysis. See README "Video analysis".');
let [input, language = 'auto'] = process.argv.slice(2);
if (!input) throw new Error('Usage: npm run analyse -- <video file or URL of your own post> [en|hi|auto]');

if (/^https?:\/\//i.test(input)) {
  const dir = path.join(studio, 'incoming');
  const before = new Set(existsSync(dir) ? readdirSync(dir) : []);
  console.log('Downloading with yt-dlp (your own posts only)...');
  const dl = spawnSync(path.join(bin, 'yt-dlp'), ['--no-playlist', '-f', 'mp4/best', '-o', path.join(dir, '%(uploader)s-%(id)s.%(ext)s'), input], { stdio: 'inherit' });
  if (dl.status !== 0) throw new Error('Download failed. Instagram often blocks automated downloads; save the video from the app instead and pass the file path.');
  const added = readdirSync(dir).filter((f) => !before.has(f)).map((f) => path.join(dir, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (!added.length) throw new Error('yt-dlp finished but no new file appeared in incoming/.');
  input = added[0];
}
const result = spawnSync(python, ['-I', path.join(studio, 'scripts', 'analyse.py'), path.resolve(input), language], { stdio: 'inherit', cwd: studio });
process.exit(result.status ?? 1);
