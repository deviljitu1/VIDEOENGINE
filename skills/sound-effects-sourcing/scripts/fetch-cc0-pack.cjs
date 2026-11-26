/**
 * Fetch open CC0 sound effects from Kenney Public Domain repositories on GitHub.
 *
 * Downloads:
 *   - click.wav (real tactile UI click from kenney-ui-audio)
 *   - chime.wav (real clean confirmation chime from kenney-interface-sounds)
 *
 * Converted automatically to 48000 Hz 16-bit PCM WAV.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const targetDir = path.resolve('assets/sfx');
fs.mkdirSync(targetDir, { recursive: true });

const downloads = [
  {
    name: 'click.wav',
    url: 'https://raw.githubusercontent.com/Calinou/kenney-ui-audio/master/addons/kenney_ui_audio/click1.wav',
    author: 'Kenney (Asset: UI Audio)',
    license: 'CC0 1.0 Universal',
    repo: 'https://github.com/Calinou/kenney-ui-audio'
  },
  {
    name: 'chime.wav',
    url: 'https://raw.githubusercontent.com/Calinou/kenney-interface-sounds/master/addons/kenney_interface_sounds/confirmation_001.wav',
    author: 'Kenney (Asset: Interface Sounds)',
    license: 'CC0 1.0 Universal',
    repo: 'https://github.com/Calinou/kenney-interface-sounds'
  }
];

function downloadFile(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadFile(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

async function run() {
  console.log('Downloading Kenney CC0 public domain samples...');
  const attrPath = path.join(targetDir, 'attribution.json');
  let attr = {};
  try { attr = JSON.parse(fs.readFileSync(attrPath, 'utf8')); } catch {}

  for (const item of downloads) {
    const rawPath = path.join(targetDir, 'raw-' + item.name);
    const finalPath = path.join(targetDir, item.name);
    console.log(`Downloading ${item.name} from ${item.url}...`);
    try {
      const buf = await downloadFile(item.url);
      fs.writeFileSync(rawPath, buf);

      // Resample to 48000 Hz mono PCM 16-bit
      execFileSync('ffmpeg', [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-i', rawPath,
        '-ar', '48000', '-ac', '1', '-acodec', 'pcm_s16le',
        finalPath
      ]);
      fs.unlinkSync(rawPath);
      console.log(`Successfully saved & resampled: ${finalPath}`);

      attr[item.name] = {
        author: item.author,
        license: item.license,
        source: item.repo,
        downloadedAt: new Date().toISOString()
      };
    } catch (e) {
      console.error(`Failed to download ${item.name}: ${e.message}`);
    }
  }

  fs.writeFileSync(attrPath, JSON.stringify(attr, null, 2));
  console.log(`Updated attribution: ${attrPath}`);
}

run();

