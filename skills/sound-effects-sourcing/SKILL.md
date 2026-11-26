---
name: sound-effects-sourcing
description: >-
  Search, download, convert, and place real recorded sound effects from free
  CC0/royalty-free platforms (Freesound, Pixabay, Mixkit) into video projects.
  Use when the user asks to add, improve, replace, or source sound effects,
  foley, whooshes, clicks, chimes, impacts, or ambient audio for a video edit.
  Also use when procedurally generated (math-based) sound effects need to be
  replaced with real recorded samples. Do not use for background music or
  voiceover generation.
---

# Sound Effects Sourcing Skill

Source real recorded sound effects from free platforms and integrate them into
the Frameforge / Remotion video pipeline.

## Supported Platforms

| Platform | API | License | Download Format |
|---|---|---|---|
| **Freesound.org** | REST API v2 (preview URLs, no OAuth needed) | CC0 / Creative Commons | WAV or MP3 preview |
| **Pixabay.com** | Direct download | Pixabay License (free, no attribution) | MP3 |
| **Mixkit.co** | Direct download | Mixkit License (free for commercial) | WAV / MP3 |

## Prerequisites

### Freesound API Key (Required for Freesound)

Freesound requires a free API key for searching. The user must:
1. Register at https://freesound.org/home/register/
2. Apply for an API key at https://freesound.org/apiv2/apply/
3. Store the key in an environment variable or pass it directly

Check for the key:
```powershell
$env:FREESOUND_API_KEY
```

If not set, ask the user to provide it or skip Freesound and use Pixabay/Mixkit instead.

> [!IMPORTANT]
> Never hardcode API keys in scripts. Always read from environment variables
> or prompt the user.

## Step 1: Identify What Sound Effects Are Needed

Analyze the video project to determine what effects are required. Common categories:

| Category | Examples | Typical Use |
|---|---|---|
| **Transitions** | Whoosh, swoosh, swipe | Scene cuts, wipe transitions |
| **UI / Tactile** | Click, tap, pop, snap | Button presses, logo reveals, text appearances |
| **Notifications** | Chime, bell, ding, alert | Message arrivals, enquiry animations |
| **Mechanical** | Shutter, gate, latch, lock | Physical object animations |
| **Impacts** | Boom, hit, thud, slam | Brand reveals, emphasis moments |
| **Risers** | Build-up, tension, swell | Pre-climax moments |
| **Ambient** | Room tone, crowd, traffic | Background atmosphere |

## Step 2: Search and Download

### Option A: Freesound API (Best Quality, CC0)

Use the search script to find and download sounds:

```powershell
node .agents/skills/sound-effects-sourcing/scripts/freesound-search.cjs "cinematic whoosh" --license=cc0 --duration=0.2-2.0 --limit=5
```

The script will:
1. Search Freesound for matching sounds
2. Display results with ID, name, duration, license, and tags
3. Download the HQ MP3 preview (no OAuth needed for previews)
4. Convert to 48 kHz WAV using FFmpeg
5. Save to `assets/sfx/`

### Option B: Manual Download (Pixabay / Mixkit)

If no Freesound API key is available:
1. Search on https://pixabay.com/sound-effects/ or https://mixkit.co/free-sound-effects/
2. Ask the user to download the files
3. Place them in `assets/sfx/`
4. Convert to standard format:

```powershell
ffmpeg -i "assets/sfx/downloaded-file.mp3" -ar 48000 -ac 1 -acodec pcm_s16le "assets/sfx/whoosh.wav"
```

### Option C: Use the batch sourcing script

For a complete set of effects, run the batch script which searches for all
common categories at once:

```powershell
node .agents/skills/sound-effects-sourcing/scripts/batch-source.cjs
```

## Step 3: Convert to Standard Format

All sound effects must be normalized to match the project audio pipeline:

- **Sample Rate**: 48000 Hz (matching the Remotion/FFmpeg pipeline)
- **Bit Depth**: 16-bit PCM
- **Channels**: Mono source files (stereo panning is applied by the placement script)
- **Format**: WAV

Conversion command:
```powershell
ffmpeg -i input.mp3 -ar 48000 -ac 1 -acodec pcm_s16le -y output.wav
```

For batch conversion of everything in `assets/sfx/`:
```powershell
Get-ChildItem assets/sfx/*.mp3 | ForEach-Object { ffmpeg -i $_.FullName -ar 48000 -ac 1 -acodec pcm_s16le -y ($_.FullName -replace '\.mp3$','.wav') }
```

## Step 4: Place Effects at Timestamps

### For Remotion projects

Update or create a new effects generator script that reads real samples instead
of synthesizing from math. Use the placement script:

```powershell
node .agents/skills/sound-effects-sourcing/scripts/place-effects.cjs
```

The placement script reads a cue manifest (JSON) mapping timestamps to sample
files, applies per-cue volume, stereo panning, fade-in/out, and pitch shift,
then writes a stereo WAV file.

#### Cue Manifest Format (`assets/sfx/cues.json`)

```json
[
  {
    "at": 3.3,
    "file": "assets/sfx/whoosh.wav",
    "gain": 0.8,
    "pan": -0.4,
    "fadeIn": 0.02,
    "fadeOut": 0.05,
    "label": "scene transition whoosh"
  },
  {
    "at": 3.7,
    "file": "assets/sfx/click.wav",
    "gain": 0.6,
    "pan": 0.1,
    "label": "UI tap"
  }
]
```

### For Frameforge timeline projects

Import sound effects as media assets and place them on the audio track:
1. Copy WAV files to `data/media/`
2. Add them to the project media array via `POST /api/media`
3. Create clips on the appropriate audio track with precise start times

## Step 5: Mix and Master

After placing effects, remix the full audio:

```powershell
# Combine voice, music, and effects into final mix
ffmpeg -i voice.wav -i music-edit.wav -i effects.wav -filter_complex "
  [0:a]aformat=sample_rates=48000:channel_layouts=mono[v];
  [1:a]aformat=sample_rates=48000[m];
  [2:a]aformat=sample_rates=48000[e];
  [v][m][e]amix=inputs=3:duration=longest[mix];
  [mix]loudnorm=I=-14:TP=-1.5:LRA=7[final]
" -map "[final]" mix.wav
```

## Step 6: Verify

1. Listen to the generated effects.wav in isolation to check timing and quality
2. Listen to the full mix.wav to check balance between voice, music, and effects
3. Measure loudness:
   ```powershell
   ffmpeg -i mix.wav -af ebur128 -f null -
   ```
   Target: Integrated loudness around -14 LUFS

## Asset Attribution

Always maintain an attribution manifest when using non-CC0 sounds:

```json
{
  "whoosh.wav": {
    "source": "freesound.org",
    "id": 369165,
    "author": "crackles04",
    "license": "CC0",
    "url": "https://freesound.org/people/crackles04/sounds/369165/"
  }
}
```

Save this to `assets/sfx/attribution.json` and reference it in edit notes.

> [!CAUTION]
> Always verify the license of downloaded sounds before using them in commercial
> video projects. CC0 is safest (no restrictions). Creative Commons BY requires
> attribution. Never use sounds with NC (non-commercial) restrictions in
> commercial work.

