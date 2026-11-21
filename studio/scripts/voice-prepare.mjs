// Prepare a voice recording you supply so a video can be built to its timing.
//   npm run voice:prepare -- <path-to-voice-file> <job-slug> [language|auto]
// - creates the job if it does not exist (same files as job:new)
// - copies the voice, unchanged, to public/jobs/<slug>/voice.<ext>; your original is never modified
// - measures duration, loudness and true peak
// - writes a word-timed transcript (local Whisper, offline) and draft captions
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const [source, slug, language = 'auto'] = process.argv.slice(2);
if (!source || !slug) throw new Error('Usage: npm run voice:prepare -- <voice file> <job-slug> [language|auto]');
if (!existsSync(source)) throw new Error(`Voice file not found: ${source}`);
const run = (command, args) => {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  if (result.error || result.status !== 0) throw new Error(`${command} failed: ${result.error?.message ?? result.stderr.slice(-2000)}`);
  return result;
};

const jobDir = path.join('jobs', slug);
if (!existsSync(jobDir)) run(process.execPath, ['scripts/new-job.mjs', slug]);
const ext = path.extname(source).toLowerCase() || '.wav';
const publicPath = path.join('public', 'jobs', slug, `voice${ext}`);
if (existsSync(publicPath)) throw new Error(`${publicPath} already exists; remove it or use another job slug.`);
copyFileSync(source, publicPath);

const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', publicPath]).stdout);
const audio = probe.streams.find((s) => s.codec_type === 'audio');
if (!audio) throw new Error('No audio stream found in the voice file.');
const loud = run('ffmpeg', ['-hide_banner', '-nostats', '-i', publicPath, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']).stderr;
const values = JSON.parse(loud.match(/\{\s*"input_i"[\s\S]*?\}/)[0]);

console.log('Transcribing locally (offline Whisper small)...');
const transcriptPath = path.join(jobDir, 'voice.transcript.json');
const whisper = spawnSync('uv', ['run', '--offline', '--python', '3.12', '--with', 'faster-whisper', 'python', '-I', 'scripts/transcribe.py', publicPath, transcriptPath, language], { stdio: 'inherit', windowsHide: true });
if (whisper.status !== 0) throw new Error('Transcription failed; see the output above.');
const transcript = JSON.parse(readFileSync(transcriptPath, 'utf8'));

// Draft captions: split segments into short lines (max ~6 words / 32 chars) on word timings.
const captions = [];
for (const segment of transcript.segments) {
  let line = [];
  const flush = () => { if (line.length) captions.push({ start: line[0].start, end: line.at(-1).end, text: line.map((w) => w.word).join(' ') }); line = []; };
  for (const word of segment.words) {
    if (line.length >= 6 || (line.map((w) => w.word).join(' ').length + word.word.length > 32)) flush();
    line.push(word);
  }
  flush();
}
writeFileSync(path.join(jobDir, 'voice-captions.json'), JSON.stringify(captions, null, 2));

const report = {
  preparedAt: new Date().toISOString(),
  source: path.resolve(source),
  voice: publicPath.replaceAll('\\', '/').replace(/^public\//, ''),
  durationSeconds: Number(probe.format.duration),
  codec: audio.codec_name, sampleRate: Number(audio.sample_rate), channels: audio.channels,
  integratedLUFS: Number(values.input_i), truePeakDbTP: Number(values.input_tp), loudnessRangeLU: Number(values.input_lra),
  language: transcript.language,
  words: transcript.segments.reduce((n, s) => n + s.words.length, 0),
  notes: [
    'The video is built to this voice: scene cuts and on-screen text follow voice.transcript.json word timings.',
    'Transcript and captions are machine drafts; check names, numbers and Hinglish spellings before rendering.',
    Number(values.input_tp) > -1 ? 'True peak is above -1 dBTP: lower the voice gain in the mix.' : 'True peak is within limits.',
  ],
};
writeFileSync(path.join(jobDir, 'voice-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
console.log(`\nReady: ${jobDir}. Add the brief, then build scenes to the word timings in voice.transcript.json.`);
