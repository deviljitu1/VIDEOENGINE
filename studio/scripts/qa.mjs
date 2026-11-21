import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const file = path.resolve(process.argv[2] ?? 'out/diagnostics/render-check.mp4');
const run = (command, args) => {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  if (result.error || result.status !== 0) throw new Error(`${command} failed: ${result.error?.message ?? result.stderr}`);
  return result;
};
const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
const video = probe.streams.find(s => s.codec_type === 'video');
const audio = probe.streams.find(s => s.codec_type === 'audio');
if (!video || video.codec_name !== 'h264' || video.pix_fmt !== 'yuv420p') throw new Error('Expected H.264 yuv420p video.');
const expected = existsSync(`${file}.metadata.json`) ? JSON.parse(readFileSync(`${file}.metadata.json`, 'utf8')) : null;
if (expected) {
  const [n, d] = video.avg_frame_rate.split('/').map(Number);
  if (video.width !== expected.width || video.height !== expected.height || Math.abs(n / d - expected.fps) > 0.01 || Math.abs(Number(probe.format.duration) - expected.durationInFrames / expected.fps) > 0.1 || (expected.audioExpected && !audio)) throw new Error('Rendered metadata does not match composition.');
}
const decode = run('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-']);
if (decode.stderr.trim()) throw new Error(`Decode errors: ${decode.stderr}`);
let loudness = null;
if (audio) {
  const measured = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']).stderr;
  const json = measured.match(/\{\s*"input_i"[\s\S]*?\}/);
  if (!json) throw new Error('Could not measure audio loudness.');
  const values = JSON.parse(json[0]);
  loudness = { integratedLUFS: values.input_i, truePeakDbTP: values.input_tp, loudnessRangeLU: values.input_lra };
  if (Number(values.input_tp) > -1) throw new Error('Audio true peak exceeds -1 dBTP; reduce gain and re-render.');
  if (expected?.technicalTestOnly && Number(values.input_tp) < -35) throw new Error('Diagnostic click is unexpectedly quiet; check cue gain and envelopes.');
}
const sampleRate = 6 / Number(probe.format.duration);
run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `fps=${sampleRate},scale=480:-1,tile=3x2:padding=8:color=gray`, '-frames:v', '1', '-update', '1', `${file}.contact-sheet.png`]);
const report = { checkedAt: new Date().toISOString(), file, decode: 'passed', metadata: expected ? 'matched' : 'not compared', video: { codec: video.codec_name, width: video.width, height: video.height, fps: video.avg_frame_rate, frames: video.nb_frames, duration: probe.format.duration }, audio: audio ? { codec: audio.codec_name, sampleRate: audio.sample_rate, ...loudness } : null, humanVisualReview: 'required outside this script', listeningReview: 'not performed by this script', note: 'Sparse diagnostic clicks do not have a programme loudness target. For production, review loudness against the selected delivery target, readability, transitions, captions and event-level A/V sync.' };
writeFileSync(`${file}.qa.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
