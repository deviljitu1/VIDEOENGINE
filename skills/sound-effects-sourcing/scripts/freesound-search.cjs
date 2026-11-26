/**
 * Freesound.org search and download script.
 *
 * Usage:
 *   node freesound-search.cjs "cinematic whoosh" [--license=cc0] [--duration=0.2-2.0] [--limit=5] [--download=1]
 *
 * Searches for sounds, displays results, and optionally downloads the HQ MP3
 * preview (no OAuth needed). Converts to 48 kHz mono WAV via FFmpeg.
 *
 * Requires: FREESOUND_API_KEY environment variable.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

// ── Parse arguments ──
const args = process.argv.slice(2);
const query = args.filter(a => !a.startsWith('--')).join(' ');
const flags = Object.fromEntries(
  args.filter(a => a.startsWith('--')).map(a => {
    const [k, v] = a.slice(2).split('=');
    return [k, v ?? 'true'];
  })
);

const license = flags.license || '';       // cc0, Attribution, etc.
const limit = parseInt(flags.limit) || 5;
const download = flags.download || '0';    // which result index to download (1-based), or 0 for none
const outDir = flags.out || 'assets/sfx';

const API_KEY = process.env.FREESOUND_API_KEY;

if (!query) {
  console.error('Usage: node freesound-search.cjs "search query" [--license=cc0] [--limit=5] [--download=1]');
  process.exit(1);
}
if (!API_KEY) {
  console.error('Error: FREESOUND_API_KEY environment variable not set.');
  console.error('Get a free key at: https://freesound.org/apiv2/apply/');
  process.exit(1);
}

// ── HTTP GET helper ──
function httpGet(url) {
  return new Promise((resolve, reject) => {
    const handler = (res) => {
      // Follow redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redirectUrl = res.headers.location;
        const mod = redirectUrl.startsWith('https') ? https : require('http');
        mod.get(redirectUrl, handler).on('error', reject);
        return;
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks) }));
    };
    https.get(url, handler).on('error', reject);
  });
}

// ── Duration filter ──
let durationFilter = '';
if (flags.duration) {
  const [min, max] = flags.duration.split('-').map(Number);
  if (!isNaN(min) && !isNaN(max)) {
    durationFilter = ` duration:[${min} TO ${max}]`;
  }
}

// ── License filter ──
let licenseFilter = '';
if (license === 'cc0') {
  licenseFilter = ' license:"Creative Commons 0"';
} else if (license) {
  licenseFilter = ` license:"${license}"`;
}

async function main() {
  const filter = encodeURIComponent((durationFilter + licenseFilter).trim());
  const searchUrl = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(query)}&filter=${filter}&fields=id,name,username,duration,license,tags,previews,avg_rating,num_ratings&page_size=${limit}&token=${API_KEY}`;

  console.log(`Searching Freesound for: "${query}"${durationFilter}${licenseFilter}`);
  console.log('');

  const res = await httpGet(searchUrl);
  if (res.status !== 200) {
    console.error(`API error ${res.status}: ${res.body.toString()}`);
    process.exit(1);
  }

  const data = JSON.parse(res.body.toString());

  if (!data.results || data.results.length === 0) {
    console.log('No results found. Try different search terms.');
    process.exit(0);
  }

  console.log(`Found ${data.count} results (showing top ${data.results.length}):\n`);

  data.results.forEach((s, i) => {
    const rating = s.avg_rating ? `${s.avg_rating.toFixed(1)}/5 (${s.num_ratings})` : 'unrated';
    console.log(`  [${i + 1}] ${s.name}`);
    console.log(`      ID: ${s.id} | Duration: ${s.duration.toFixed(2)}s | Rating: ${rating}`);
    console.log(`      Author: ${s.username} | License: ${s.license}`);
    console.log(`      Tags: ${(s.tags || []).slice(0, 8).join(', ')}`);
    console.log(`      Preview: ${s.previews?.['preview-hq-mp3'] || 'N/A'}`);
    console.log(`      Page: https://freesound.org/people/${s.username}/sounds/${s.id}/`);
    console.log('');
  });

  // ── Download if requested ──
  const dlIndex = parseInt(download) - 1;
  if (dlIndex >= 0 && dlIndex < data.results.length) {
    const sound = data.results[dlIndex];
    const previewUrl = sound.previews?.['preview-hq-mp3'];

    if (!previewUrl) {
      console.error('No preview URL available for this sound.');
      process.exit(1);
    }

    fs.mkdirSync(outDir, { recursive: true });

    const mp3Name = `freesound-${sound.id}.mp3`;
    const wavName = query.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + `.wav`;
    const mp3Path = path.join(outDir, mp3Name);
    const wavPath = path.join(outDir, wavName);

    console.log(`Downloading [${dlIndex + 1}] "${sound.name}" ...`);
    const dlRes = await httpGet(previewUrl);
    if (dlRes.status !== 200) {
      console.error(`Download failed: HTTP ${dlRes.status}`);
      process.exit(1);
    }
    fs.writeFileSync(mp3Path, dlRes.body);
    console.log(`  Saved MP3: ${mp3Path} (${(dlRes.body.length / 1024).toFixed(0)} KB)`);

    // Convert to 48 kHz mono WAV
    try {
      execFileSync('ffmpeg', [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-i', mp3Path,
        '-ar', '48000', '-ac', '1', '-acodec', 'pcm_s16le',
        wavPath
      ]);
      console.log(`  Converted: ${wavPath}`);
      // Remove intermediate MP3
      fs.unlinkSync(mp3Path);
    } catch (e) {
      console.error(`  FFmpeg conversion failed: ${e.message}`);
      console.log(`  Raw MP3 kept at: ${mp3Path}`);
    }

    // Save attribution
    const attrPath = path.join(outDir, 'attribution.json');
    let attr = {};
    try { attr = JSON.parse(fs.readFileSync(attrPath, 'utf8')); } catch {}
    attr[wavName] = {
      source: 'freesound.org',
      id: sound.id,
      author: sound.username,
      license: sound.license,
      url: `https://freesound.org/people/${sound.username}/sounds/${sound.id}/`,
      downloadedAt: new Date().toISOString()
    };
    fs.writeFileSync(attrPath, JSON.stringify(attr, null, 2));
    console.log(`  Attribution saved: ${attrPath}`);
  }

  // Output JSON for programmatic use
  if (flags.json === 'true') {
    console.log('\n--- JSON ---');
    console.log(JSON.stringify(data.results.map(s => ({
      id: s.id, name: s.name, duration: s.duration,
      license: s.license, author: s.username,
      preview: s.previews?.['preview-hq-mp3'],
      tags: s.tags?.slice(0, 10)
    })), null, 2));
  }
}

main().catch(e => { console.error(e.message); process.exit(1); });

