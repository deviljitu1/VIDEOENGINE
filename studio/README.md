# Video Engine

Reusable Codex-assisted Remotion source project. Give Codex an idea in plain language; it chooses the creative direction and produces the video. This is an agent workflow, not an unattended prompt API.


## Jobs

Each production gets a record in `jobs/<slug>/` (`npm run job:new -- <slug>`) with media in `public/jobs/<slug>/`; job media is kept out of this public repo. Register job compositions in `src/JobCompositions.tsx`. `jobs/exposure-ep1/story.json` shows the character story format.

## Git and media

Git tracks source, scripts and job records. Large media stays on disk only: `.gitignore` excludes `public/jobs/`, `raw-foorages/`, `incoming/`, `references/`, job outputs, and audio, video, review-frame and third-party reference files inside `jobs/`. Back up media separately. As of 21 Nov 2026 it takes about 1.5 GB.

## Preview and checks

Run PowerShell in `E:\Codex\Projects\VIDEO ENGINE\studio`:

```powershell
npm ci
npm run dev -- --no-open
# http://localhost:3100/RenderCheck
npm run lint
npm run check
npm run qa -- out/diagnostics/render-check.mp4
```

`RenderCheck` is a two-second technical chart with a moving marker and a recorded click at 0.50 s. It is not a creative video. Existing outputs are preserved; use `npm run check -- out/diagnostics/check-2.mp4` for another run.

## Future productions

```powershell
npm run job:new -- my-video
# Codex fills the actual brief, storyboard, assets, props and any custom scenes.
npm run render -- jobs/my-video/props.json
npm run qa -- jobs/my-video/outputs/<render-name>.mp4
```

Empty productions cannot render through the production script. Generic utilities support scenes, overlap fades, entrances, captions, local images, audio gain/fades/loops and music ducking. Extend scene components for the chosen direction. Profiles: landscape 1920×1080, portrait 1080×1920 and square 1080×1080; fps is per job. Defaults: H.264, yuv420p, CRF 18, AAC 192 kbps, two workers. Custom compositions can use `npx remotion render src/index.ts CustomId out/custom.mp4 --codec=h264`.

QA checks metadata, decoding and true peak, measures loudness, and exports a contact sheet. It does not replace frame review, caption checks, cue-level sync or listening. Adjust mixes after measurement; any loudness post-processing must be followed by QA of the delivered MP4.

## Dock character kit

Dock is the reusable DealDock mascot: a purple-and-cream plush scout with goggles and a signature wink, drawn and animated in code. Its code is in `src/characters/`, with the full guide in `src/characters/README.md` and the approved artwork in `src/characters/reference/`. In Studio, open the **Dock** folder (`DockIntro`, `DockSheet`, `DockStory`).

```powershell
npm run dock:sheets                      # model sheet and intro stills in out/characters/
npm run dock:story                       # the sample story
npm run dock:story -- jobs/my-video/dock-story.json jobs/my-video/outputs/dock-v1.mp4
```

A story is JSON: scenes, Dock's position, expressions, poses, goggles and lines. Render scripts build in `out/.bundles/` on E: and delete the build afterwards. Each build otherwise copies all of `public/`, about 750 MB, into the C: temp folder.

## Voice: ElevenLabs (several accounts) or your own recording

### ElevenLabs API keys, one per account
Keys live only in the ignored `studio/.env`. `ELEVENLABS_API_KEY` is the default account; add more as `ELEVENLABS_API_KEY_<NAME>` (for example `ELEVENLABS_API_KEY_WORK=...`). `.env.example` shows the format. Never paste keys into source, prompts or chat. The scripts never print them.

```powershell
npm run elevenlabs:accounts
npm run elevenlabs:check -- --account work
npm run elevenlabs:voices -- --account work
npm run voiceover -- jobs/my-video/voice-request.json public/jobs/my-video/voice.mp3 --account work
```

- `accounts` checks every configured account and shows its tier and remaining characters.
- `check` and `voices` are read-only.
- `voiceover` generates speech and spends credits.

Request format: `{ "account": "work", "voiceId": "voice-id-from-elevenlabs:voices", "text": "Actual script", "modelId": "eleven_multilingual_v2" }`. `account` is optional; `--account` overrides it. Without either, the default account is used.

Free-tier output isn't licensed for commercial use. On 21 Nov 2026 the default account was Free tier. Use a paid account's key for anything that will be published commercially. [API reference](https://elevenlabs.io/docs/api-reference/text-to-speech/convert).

### ElevenLabs MCP (optional)
The project's `E:CodexProjectsVIDEO ENGINE.mcp.json` registers ElevenLabs' hosted MCP server (`https://api.elevenlabs.io/v1/mcp`). It signs in with OAuth to **one** ElevenLabs account at a time, so it doesn't use these API keys. Approve it when Claude Code offers the project server, then sign in. Use the scripts above when you need to choose an account per job.

### Free local voice (Kokoro, offline)
Kokoro-82M runs on this PC's CPU with no GPU, costs nothing, and its weights are Apache-2.0, so commercial use is allowed. The model (338 MB) is in the ignored `.models/kokoro/`.

```powershell
npm run voice:local -- "Your script here." public/jobs/my-video/voice.wav af_heart
npm run voice:local -- jobs/my-video/script.txt public/jobs/my-video/voice.wav hf_alpha 0.95
```

Arguments: text (or a `.txt` file), a new output `.wav`, a voice, and an optional speed.
- **English voices:** `af_heart`, `af_bella`, `am_michael`, `am_fenrir`, `bf_emma`, `bm_george`.
- **Hindi voices:** `hf_alpha`, `hf_beta`, `hm_omega`, `hm_psi`.

Measured on 21 Nov 2026 (i5-10400, 8 GB RAM, no GPU):
- About 3 s to generate 6–7 s of speech, roughly twice real time.
- About 0.55 GB peak memory. Close heavy Chrome tabs if free RAM is under 1 GB.
- Peaks are capped at −3 dBFS automatically.

**Hindi/Hinglish:** write Hindi voice lines in Devanagari, English trade words included (`एस्टिमेटेड या कन्फर्म्ड`). Romanised Hinglish ("hamara product") comes out garbled. A Whisper round-trip test recognised the Devanagari lines nearly word for word.

Kokoro can't clone voices, and its expressiveness is below paid ElevenLabs. Use it for drafts, scratch tracks and simple narration. All of this is measured QA only; listen before publishing.


### Your own voice recording → video
Record or generate the voice yourself and give me the file. The video is built to fit it:

```powershell
npm run voice:prepare -- "C:path	omy-voice.mp3" my-video-slug
```

This command:
1. Creates the job if it doesn't exist.
2. Copies the voice unchanged to `public/jobs/<slug>/voice.<ext>`. Your original file is never modified.
3. Measures duration, loudness and true peak.
4. Writes a word-timed transcript (`jobs/<slug>/voice.transcript.json`) and draft caption lines (`voice-captions.json`) using the local Whisper small model, fully offline.
5. Writes a summary to `voice-report.json`.

Add a language code as a third argument (`en`, `hi`) or leave it on auto-detect for Hinglish. Scene cuts and on-screen text then follow the word timings. The transcript is a machine draft: check brand names, numbers and Hinglish spellings (for example, a test run heard "DealDock" as "DealDoc").

## Video analysis

```powershell
npm run analyse -- "C:path	oideo.mp4"
npm run analyse -- "C:path	oideo.mp4" hi
npm run analyse -- https://www.instagram.com/reel/<your-own-reel>/
```

The command writes `<video>.analysis/` next to the file:
- `report.md`
- `report.json`
- `hook-strip.jpg` (frames at 0, 0.5, 1, 1.5, 2 and 3 s)
- `frames/` (hook frames plus one frame per shot)

It takes about 35 s for a 15 s video on this PC. Everything runs locally and offline.

| Check | Tool |
|---|---|
| Cuts and shot lengths | PySceneDetect (BSD-3) |
| Motion on every frame: first motion, static stretches | OpenCV (Apache-2.0) |
| Freeze and black frames, loudness, true peak | FFmpeg |
| Tempo, beats, cut-on-beat, silences | librosa (ISC) |
| Transcript with word timings, speech rate, hook line | Local Whisper small |
| Voice emotion on speech (neutral / happy / angry / sad) | `superb/wav2vec2-base-superb-er` (Apache-2.0) |
| Sound character (music mood, SFX, speech over music) | CLAP `laion/clap-htsat-unfused` (Apache-2.0) |
| Download of **your own** Reel from a URL | yt-dlp (Unlicense), no login |

The tools are in the ignored `.venv-analysis/` (1.1 GB, Python 3.12, CPU torch); the models are in `.models/hf/` (951 MB). The uv download cache for this environment is `E:Codex.uv-cache`, which keeps drive C: free. Models load one at a time, so the analysis fits in about 1 GB of free RAM.

Limits:
- Emotion and CLAP results are model estimates, not listening.
- Motion is measured on every frame but judged numerically.
- Nothing predicts views.
- Download only your own posts, or posts you have permission to use. Instagram's terms forbid scraping and it often blocks yt-dlp, so saving the video from the app is the reliable route.

## Dependencies and rights

Detected Node 26.10.0/npm 11.19.1 and FFmpeg/FFprobe 9.0.2. All Remotion packages are pinned to 4.0.539. Patched Zod 4.6.6 overrides the vulnerable transitive version ([advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)). Remotion 4.0.539's version checker expects Zod 4.5.4, so it prints a compatibility warning, but Studio, type checking and renders pass with 4.6.6.

**Don't upgrade to 4.0.545.** It was tried on 21 Nov 2026 and reverted. Its `@remotion/media` drops the first ~2–3 ms of Ogg/Vorbis audio. The level stays correct (a WAV tone renders at exactly unity gain), but short SFX lose their attack: the diagnostic click peaked 10 dB low, and the DealDock jobs use Ogg pops, whooshes and clicks. WAV sources aren't affected. Before any future upgrade, render `RenderCheck` and confirm the QA true peak is still about −12.8 dBTP. `npm audit --omit=dev` reports 0 vulnerabilities. A moderate, dev-only minimatch advisory sits under ESLint (`@remotion/eslint-config-flat` → `typescript-eslint`); it affects linting only, not renders. Don't run `npm audit fix --force`: it would downgrade the ESLint config. Run npm audit after upgrades, and upgrade all Remotion packages together. The renderer downloads Chrome Headless Shell as needed.

Installed skills: official `remotion-best-practices`, `sound-effects`, three optional `explainer-*` skills, and custom `video-production`; existing `motion-design` remains available. New skills are available on the next turn. Upstream revisions are recorded in `setup-manifest.json`. Optional explainer HTML examples are adapted to Remotion.

[Remotion terms](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md) permit free use for eligible individuals, companies with up to three employees, non-profits and non-commercial evaluation. Other users need a Company License; eligibility has not been established. [Eligibility and pricing](https://www.remotion.dev/docs/license/pricing).

Barty-Bart code/docs are MIT; media have separate rights. Only the diagnostic Kenney click was copied. Its [pack page](https://kenney.nl/assets/interface-sounds) declares CC0, checked 2026-10-29. See `licenses/` and `asset-manifest.json`. The installed library's full licence list includes runtime Mixkit assets that were not downloaded. Verify each future asset's terms. The inspected official skills revision had no repository-wide licence file; that guidance is installed for authoring and is not packaged with deliverables. Voice/music plan rights and fonts must be verified per production. No music subscription was provisioned. A local faster-whisper-small transcription model is cached in the ignored `.models/whisper/`.
