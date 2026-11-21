import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const slug = process.argv[2];
if (!slug || !/^[a-z][a-z0-9-]{1,60}$/.test(slug)) throw new Error('Usage: npm run job:new -- lowercase-job-name');
const dir = path.join('jobs', slug);
mkdirSync('jobs', { recursive: true });
mkdirSync(dir);
mkdirSync(path.join('public', 'jobs', slug), { recursive: true });
const files = {
  'brief.txt': '',
  'storyboard.json': { status: 'awaiting-brief', audience: null, message: null, direction: null, scenes: [], audioCues: [], assumptions: [] },
  'assets.json': { assets: [], requiredFields: ['id', 'path', 'kind', 'sourceUrl', 'author', 'license', 'licenseUrl', 'verifiedOn', 'allowedUse', 'attribution', 'redistributionAllowed', 'sha256'], note: 'Record original assets as original and user assets as user-provided; verify external licences for the actual use.' },
  'props.json': { profile: 'landscape', fps: 30, transitionSeconds: 0.35, brand: { background: '#141414', foreground: '#ffffff', accent: '#bcbcbc', fontFamily: 'Arial, sans-serif' }, scenes: [], audio: [], captions: [] },
};
for (const [name, value] of Object.entries(files)) writeFileSync(path.join(dir, name), typeof value === 'string' ? value : JSON.stringify(value, null, 2), { flag: 'wx' });
console.log(`Created ${dir}. Add the actual brief before planning scenes.`);
