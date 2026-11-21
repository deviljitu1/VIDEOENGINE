// ElevenLabs helper with multiple accounts. Key values are never printed.
//   npm run elevenlabs:accounts                        list configured accounts and check each (read-only)
//   npm run elevenlabs:check -- [--account name]       read-only connection check
//   npm run elevenlabs:voices -- [--account name]      list voices on that account (read-only)
//   npm run voiceover -- <request.json> <out.mp3> [--account name]   generate speech (uses credits)
// Accounts live in the ignored studio/.env:
//   ELEVENLABS_API_KEY=...            default account
//   ELEVENLABS_API_KEY_WORK=...       account "work"   (any name: letters, digits, underscore)
// A request file can also name its account: { "account": "work", "voiceId": "...", "text": "..." }
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const API = 'https://api.elevenlabs.io';
const args = process.argv.slice(2);
const flag = args.indexOf('--account');
const accountArg = flag >= 0 ? args.splice(flag, 2)[1] : undefined;
const [mode, requestFile, out] = args;

const accounts = () => Object.keys(process.env)
  .filter((name) => /^ELEVENLABS_API_KEY(_[A-Z0-9_]+)?$/i.test(name) && process.env[name]?.trim())
  .map((name) => ({ name: name === 'ELEVENLABS_API_KEY' ? 'default' : name.slice('ELEVENLABS_API_KEY_'.length).toLowerCase(), variable: name }));

const keyFor = (account = 'default') => {
  const variable = account === 'default' ? 'ELEVENLABS_API_KEY' : `ELEVENLABS_API_KEY_${account.toUpperCase()}`;
  const key = process.env[variable]?.trim();
  if (!key) {
    const known = accounts().map((a) => a.name).join(', ') || 'none';
    throw new Error(`No key for ElevenLabs account "${account}" (${variable}). Configured accounts: ${known}. Add it to the ignored studio/.env. No API call made.`);
  }
  return key;
};

const call = async (key, path, init = {}) => {
  const response = await fetch(API + path, { ...init, headers: { 'xi-api-key': key, ...init.headers }, signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`ElevenLabs returned HTTP ${response.status} for ${path.split('?')[0]}. Check key scope, credits and account access. Response body withheld to protect account details.`);
  return response;
};

const credits = async (key) => {
  try {
    const sub = await (await call(key, '/v1/user/subscription')).json();
    return `${sub.tier ?? 'unknown'} tier, ${Math.max(0, (sub.character_limit ?? 0) - (sub.character_count ?? 0))} characters left`;
  } catch {
    return 'connected (subscription details not readable with this key scope)';
  }
};

if (mode === 'accounts') {
  const list = accounts();
  if (!list.length) { console.log('No ElevenLabs accounts configured. Add ELEVENLABS_API_KEY or ELEVENLABS_API_KEY_<NAME> to studio/.env.'); process.exitCode = 2; }
  for (const account of list) {
    try { await call(keyFor(account.name), '/v2/voices?page_size=1').then((r) => r.body?.cancel()); console.log(`${account.name.padEnd(16)} OK  ${await credits(keyFor(account.name))}`); }
    catch (error) { console.log(`${account.name.padEnd(16)} FAILED  ${error.message}`); }
  }
  console.log('Read-only checks; nothing was generated. Free-tier output is not licensed for commercial use.');
} else if (mode === 'check') {
  const account = accountArg ?? 'default';
  await call(keyFor(account), '/v2/voices?page_size=1').then((r) => r.body?.cancel());
  console.log(`ElevenLabs account "${account}" verified: ${await credits(keyFor(account))}. Read-only check; no generation requested.`);
} else if (mode === 'voices') {
  const account = accountArg ?? 'default';
  const { voices = [] } = await (await call(keyFor(account), '/v2/voices?page_size=100')).json();
  for (const voice of voices) console.log(`${voice.voice_id}  ${voice.name}  [${voice.category ?? ''}]  ${Object.values(voice.labels ?? {}).join(', ')}`);
  console.log(`${voices.length} voices on account "${account}". Read-only.`);
} else if (mode === 'tts') {
  if (!requestFile || !out) throw new Error('Usage: npm run voiceover -- <request.json> <new-output.mp3> [--account name]');
  const request = JSON.parse(readFileSync(requestFile, 'utf8').replace(/^﻿/, ''));
  if (existsSync(out) || !request.voiceId || !request.text) throw new Error('TTS requires voiceId and text, and an output filename that does not exist yet.');
  const account = accountArg ?? request.account ?? 'default';
  const response = await call(keyFor(account), `/v1/text-to-speech/${encodeURIComponent(request.voiceId)}?output_format=${request.outputFormat ?? 'mp3_44100_128'}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text: request.text, model_id: request.modelId ?? 'eleven_multilingual_v2', ...(request.voiceSettings ? { voice_settings: request.voiceSettings } : {}) }),
  });
  writeFileSync(out, Buffer.from(await response.arrayBuffer()), { flag: 'wx' });
  console.log(`Saved voiceover from account "${account}": ${out}`);
} else {
  throw new Error('Use: accounts | check | voices | tts <request.json> <output.mp3>  (optionally --account name)');
}
