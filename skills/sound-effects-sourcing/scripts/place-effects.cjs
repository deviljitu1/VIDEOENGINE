/**
 * Place real sound effect samples at exact timestamps with stereo panning.
 *
 * Usage:
 *   node place-effects.cjs [cues.json] [output.wav]
 *
 * Default:
 *   Reads from assets/sfx/cues.json
 *   Writes to motion-studio/public/<client>/<video>/effects.wav
 *
 * Cue format:
 *   [
 *     {
 *       "at": 3.3,              // timestamp in seconds
 *       "file": "assets/sfx/whoosh.wav",  // path to WAV sample
 *       "gain": 0.8,            // volume multiplier (0-2, default 1.0)
 *       "pan": -0.4,            // stereo pan (-1=left, 0=center, +1=right)
 *       "fadeIn": 0.02,         // fade-in duration in seconds (default 0)
 *       "fadeOut": 0.05,        // fade-out duration in seconds (default 0)
 *       "pitch": 1.0,           // playback speed/pitch multiplier (default 1.0)
 *       "trim": [0, 0.5],       // [start, end] in seconds to trim the sample
 *       "label": "description"  // for the cue manifest
 *     }
 *   ]
 *
 * Requirements:
 *   - All input WAV files must be 48 kHz, 16-bit PCM (mono or stereo).
 *     Use FFmpeg to convert first:
 *     ffmpeg -i input.mp3 -ar 48000 -ac 1 -acodec pcm_s16le output.wav
 *   - The impact.f32 sample can still be referenced for backward compatibility.
 */

const fs = require('fs');
const path = require('path');

const RATE = 48000;
const TOTAL_DURATION = process.argv[4] ? parseFloat(process.argv[4]) : 39; // seconds
const LEN = Math.round(TOTAL_DURATION * RATE);

// ── Parse arguments ──
const cuesPath = process.argv[2] || 'assets/sfx/cues.json';
const outputPath = process.argv[3] || 'motion-studio/public/<client>/<video>/effects.wav';

// ── Stereo output buffers ──
const L = new Float32Array(LEN);
const R = new Float32Array(LEN);

/**
 * Read a 16-bit PCM WAV file and return Float32 samples (interleaved if stereo).
 */
function readWav(filePath) {
  const buf = fs.readFileSync(filePath);

  // Validate RIFF header
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`Not a valid WAV file: ${filePath}`);
  }

  // Find fmt chunk
  let offset = 12;
  let channels = 1, sampleRate = RATE, bitsPerSample = 16;
  let dataOffset = -1, dataSize = 0;

  while (offset < buf.length - 8) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);

    if (chunkId === 'fmt ') {
      channels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (chunkId === 'data') {
      dataOffset = offset + 8;
      dataSize = chunkSize;
    }

    offset += 8 + chunkSize;
    if (chunkSize % 2 !== 0) offset++; // padding byte
  }

  if (dataOffset < 0) throw new Error(`No data chunk in: ${filePath}`);

  if (sampleRate !== RATE) {
    console.warn(`  Warning: ${filePath} is ${sampleRate} Hz, expected ${RATE} Hz. Convert first.`);
  }

  const bytesPerSample = bitsPerSample / 8;
  const totalSamples = Math.floor(dataSize / bytesPerSample);
  const frames = Math.floor(totalSamples / channels);
  const samples = new Float32Array(frames * channels);

  for (let i = 0; i < totalSamples && i < samples.length; i++) {
    const bytePos = dataOffset + i * bytesPerSample;
    if (bytePos + bytesPerSample > buf.length) break;

    if (bitsPerSample === 16) {
      samples[i] = buf.readInt16LE(bytePos) / 32768;
    } else if (bitsPerSample === 24) {
      const val = (buf[bytePos] | (buf[bytePos + 1] << 8) | (buf[bytePos + 2] << 16));
      samples[i] = ((val & 0x800000) ? val - 0x1000000 : val) / 8388608;
    } else if (bitsPerSample === 32) {
      samples[i] = buf.readFloatLE(bytePos);
    }
  }

  return { samples, channels, frames, sampleRate };
}

/**
 * Read the legacy impact.f32 raw float file.
 */
function readF32(filePath) {
  const buf = fs.readFileSync(filePath);
  const frames = buf.length / 4;
  const samples = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    samples[i] = buf.readFloatLE(i * 4);
  }
  return { samples, channels: 1, frames, sampleRate: RATE };
}

/**
 * Place a sound into the stereo buffers.
 */
function place(cue, audio) {
  const gain = cue.gain ?? 1.0;
  const pan = cue.pan ?? 0;
  const fadeIn = (cue.fadeIn ?? 0) * RATE;
  const fadeOut = (cue.fadeOut ?? 0) * RATE;
  const pitch = cue.pitch ?? 1.0;

  const trimStart = cue.trim ? Math.floor(cue.trim[0] * RATE) : 0;
  const trimEnd = cue.trim ? Math.floor(cue.trim[1] * RATE) : audio.frames;
  const trimLen = trimEnd - trimStart;

  // Equal-power panning coefficients
  const angle = (pan + 1) * Math.PI / 4;
  const panL = Math.cos(angle);
  const panR = Math.sin(angle);

  const startSample = Math.round(cue.at * RATE);

  for (let i = 0; i < trimLen / pitch; i++) {
    const outK = startSample + i;
    if (outK < 0 || outK >= LEN) continue;

    // Source sample index (with pitch shifting via resampling)
    const srcIdx = trimStart + Math.floor(i * pitch);
    if (srcIdx >= trimEnd) break;

    let sample;
    if (audio.channels === 1) {
      sample = audio.samples[srcIdx];
    } else {
      // Mix stereo to mono for re-panning
      sample = (audio.samples[srcIdx * 2] + audio.samples[srcIdx * 2 + 1]) * 0.5;
    }

    // Apply gain
    sample *= gain;

    // Apply fades
    const posInTrim = i * pitch;
    if (fadeIn > 0 && posInTrim < fadeIn) {
      sample *= posInTrim / fadeIn;
    }
    if (fadeOut > 0 && posInTrim > trimLen - fadeOut) {
      sample *= (trimLen - posInTrim) / fadeOut;
    }

    // Write to stereo buffers with panning
    L[outK] += sample * panL;
    R[outK] += sample * panR;
  }
}

// ── Main ──
console.log(`Reading cues from: ${cuesPath}`);

if (!fs.existsSync(cuesPath)) {
  console.error(`Cue file not found: ${cuesPath}`);
  console.error('Create it first. See SKILL.md for the format.');
  process.exit(1);
}

const cues = JSON.parse(fs.readFileSync(cuesPath, 'utf8'));
console.log(`${cues.length} cues to place.\n`);

// Cache loaded audio files
const audioCache = new Map();

for (const cue of cues) {
  if (!cue.file) {
    console.warn(`  Skipping cue at ${cue.at}s: no file specified`);
    continue;
  }

  if (!fs.existsSync(cue.file)) {
    console.warn(`  Missing: ${cue.file} (cue at ${cue.at}s: ${cue.label || ''})`);
    continue;
  }

  if (!audioCache.has(cue.file)) {
    try {
      const audio = cue.file.endsWith('.f32')
        ? readF32(cue.file)
        : readWav(cue.file);
      audioCache.set(cue.file, audio);
      console.log(`  Loaded: ${cue.file} (${audio.frames / audio.sampleRate}s, ${audio.channels}ch)`);
    } catch (e) {
      console.error(`  Error loading ${cue.file}: ${e.message}`);
      continue;
    }
  }

  place(cue, audioCache.get(cue.file));
  console.log(`  Placed at ${cue.at.toFixed(2)}s: ${cue.label || path.basename(cue.file)} (gain=${(cue.gain ?? 1).toFixed(2)}, pan=${(cue.pan ?? 0).toFixed(2)})`);
}

// ── Write stereo WAV ──
const numChannels = 2;
const bytesPerSample = 2;
const dataSize = LEN * numChannels * bytesPerSample;
const b = Buffer.alloc(44 + dataSize);

b.write('RIFF', 0);
b.writeUInt32LE(b.length - 8, 4);
b.write('WAVEfmt ', 8);
b.writeUInt32LE(16, 16);
b.writeUInt16LE(1, 20);                                    // PCM
b.writeUInt16LE(numChannels, 22);                           // stereo
b.writeUInt32LE(RATE, 24);                                  // sample rate
b.writeUInt32LE(RATE * numChannels * bytesPerSample, 28);   // byte rate
b.writeUInt16LE(numChannels * bytesPerSample, 32);          // block align
b.writeUInt16LE(bytesPerSample * 8, 34);                    // bits per sample
b.write('data', 36);
b.writeUInt32LE(dataSize, 40);

for (let i = 0; i < LEN; i++) {
  const offset = 44 + i * numChannels * bytesPerSample;
  b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(L[i]))) * 32767), offset);
  b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(R[i]))) * 32767), offset + 2);
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, b);

console.log(`\nWrote: ${outputPath} (${(b.length / 1024 / 1024).toFixed(1)} MB, stereo, ${TOTAL_DURATION}s)`);

// Also write cue manifest for reference
const manifestPath = outputPath.replace(/\.wav$/, '-cues.json');
fs.writeFileSync(manifestPath, JSON.stringify(cues, null, 2));
console.log(`Cue manifest: ${manifestPath}`);

