# VIDEO ENGINE

A brand-neutral content and video engine for Claude Code: **67 skills, 6 agents**, playbooks, platform packs, a 198-style video rotation, a 75-style image-post rotation and the tools that tie them together. It works for any number of brands or clients. No client data is stored here: each workspace keeps its own `brands/<slug>/` folders.

## Install
```powershell
git clone https://github.com/deviljitu1/VIDEOENGINE.git
cd VIDEOENGINE
powershell -ExecutionPolicy Bypass -File install.ps1
```
`install.ps1` links every skill into `~/.claude/skills` and every agent into `~/.claude/agents` (junctions and hard links, so nothing is duplicated and a `git pull` updates them). It never overwrites a real folder with the same name. Start a new Claude Code chat afterwards.

Skills refer to the workspace root as `<WORKSPACE>`: the folder that holds `content-head/`, `tools/`, `brands/` and `VIDEO/`. Use this repo as that folder, or copy `content-head/` and `tools/` into your own workspace.

## What's inside
```
skills/        67 skills (one folder each, SKILL.md inside)
agents/        6 agents
content-head/  playbooks/  platforms/{instagram,linkedin,x}/  templates/brand/  tools/
tools/         clients.ps1 (brands, projects, status), image-kit/ (HTML slides → PNG + LinkedIn PDF, with text checks)
install.ps1    links skills and agents into ~/.claude
skills-lock.json, THIRD-PARTY.md
```

## Skills

### Content head (plan → post → learn)
| Skill | What it does |
|---|---|
| `content-head` | Router. Pins the brand (asks if not named), the platforms (only those named, or asks) and the task, then runs the right skill. Understands plain words ("what's pending", "voice is done", "posted <link>") |
| `brand-setup` | Adds a brand or fills its profile: audience + 8 personas, offer and true claims, pillars, voice, research topics, platforms, posting windows, competitors, moments |
| `content-radar` | Scans the platforms in scope, audits past work, picks what to post today/this week (scored /35), pushes back on weak ideas |
| `idea-bank` | Idea batches that never repeat (content DNA near-repeat check), rotating pillars, formats and hooks |
| `script-writer` | Script or post in the platform's native format with 3 hooks and a paste-ready voice-over block; runs fact-checker + audience-panel |
| `make-video` | One routine per video: topic, script, style rotation, build, automatic sound check, delivery |
| `image-post` | One routine per still: carousels (Instagram 4:5 + LinkedIn PDF), single posts, Story images, quote/data cards, product shots. Topic, slide copy with 3 cover hooks, image style rotation, build, render with text checks, delivery |
| `publish-pack` | Ready-to-post pack: slot and time, caption, first comment, alt text, tags, labels, settings checklist |
| `repurpose` | Native versions for other platforms (only the ones named) |
| `analytics-review` | Reads Insights screenshots/CSVs, records numbers, ranks posts, updates experiments, says do more / do less / test next |
| `content-research` | Sourced research notes per brand and platform |

### Video building and direction
`video-director-pipeline` (brief → concepts → storyboard → build → three motion reviews → QA → delivery), `higgsfield-flow` (AI-generated scene-by-scene videos via the Higgsfield MCP), `motion-video-director`, `frameforge-director`, `video-shotcraft`, `video-editing-skill` (talking-head edits), `opus-motion` (motion library), `saas-motion-video`, `brag`, `brag-slim`, `huashu-design`, `reverse-any-video`, `media-use`, `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `remotion-to-hyperframes`, and the Remotion set (`remotion-best-practices`, `-captions`, `-create`, `-docs`, `-interactivity`, `-license`, `-maps`, `-markup`, `-multimedia`, `-render`, `-saas`, `-studio`, `-upgrade`).

### Video styles
`lemo-opuscar` (styles 1–99), `anidoodle` (100–108 and 191–196), `saas-motion-video` with saas-motion-kit's themes (116–190), `manim-composer` + `manimce-best-practices` + `manimgl-best-practices` (114, 3Blue1Brown-style maths), `mythology-folk-scroll`, `mythology-cutout-puppets`, `mythology-luminous-diorama`, `mythology-cinematic-cel`, `mythology-chibi-cartoon`, `mythology-painterly-storybook`, `mythology-pixel-art`. The full rotation is `content-head/playbooks/video-styles-list.md` (198 styles); the rules are in `video-styles.md`.

### Image posts and carousels
`image-post` drives them. Styles come from `huashu-design` (carousel systems, infographics, slide-deck looks, design movements, East Asian print), `tools/image-kit` (clean editorial carousel), `poster-hero` (9:16 poster / Story image), `card-twitter` (16:9 quote or data card) and `mockup-device-3d` (iPhone + MacBook product shot). The rotation is `content-head/playbooks/image-styles-list.md` (75 styles, duplicates and web-only looks removed); the rules are in `image-styles.md`. Render: `cd tools/image-kit && npm install && node render.mjs --slides <piece>/slides.html --out <piece>/publish --pdf`.

### Sound and voice
`sound-effects-sourcing` (free CC0 SFX), `video-music-selection`, and the ElevenLabs set (needs an ElevenLabs key; set it up with `onboarding` or `setup-api-key`): `text-to-speech`, `speech-to-text`, `sound-effects`, `music`, `dubbing`, `voice-changer`, `voice-isolator`.

## Agents
| Agent | Capability |
|---|---|
| `trend-scout` | Scans what's happening now for one brand's buyers, only on the platforms in scope; ranked, sourced radar |
| `content-auditor` | Audits what a brand made, planned and posted: repeats, mix vs pillars, overdue slots, next style |
| `fact-checker` | Opens every source and checks dates, numbers, names and wording; brand-safety and platform-label QA |
| `audience-panel` | Reads a piece through the brand's 8 personas: where they'd scroll away, send, save, comment; ranks hooks |
| `data-analyst` | Ranks posts on each platform's key metric, finds patterns, checks panel picks against real winners |
| `competitor-watch` | Studies competitors' recent posts, outliers, formats and gaps |

## Playbooks and memory
- `workflow.md` (the 10-step flow), `scoring.md` (/35), `formats-and-hooks.md`, `rules.md`, `video-styles.md` + `video-styles-list.md`, `sound-check.md` (−14 LUFS, true peak, voice ≥10 dB over music, soft SFX), `content-dna.md`.
- Per-brand memory, created by `tools/clients.ps1 content-init`: `plan/content-dna.csv`, `strategy/rejected-and-preferences.md`, `analytics/experiments.md`.
- `content-head/tools/status.py` builds `VIDEO/<Brand>/_STATUS.md` (what's waiting on you); `sound_check.py` checks every video before delivery.

## Rules
Every brand is separate. Only the platforms named. Research is per brand. Facts are sourced and opened. Every video passes the sound check. Claude prepares files; **the user posts** (Claude never posts, sends or schedules). Keys live in `.env` files and are never committed.

Third-party skills keep their own licences: see `THIRD-PARTY.md`.
