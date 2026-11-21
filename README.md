# VIDEO ENGINE

A reusable Remotion video-production workspace for AI-assisted short-form videos, with a character kit, data-driven stories, audio mixing and QA.

- `studio/`: the Remotion project. Start with `studio/README.md`.
- `studio/src/characters/`: the character kit (artwork-based puppet, expressions, emotion effects, props, story player). See its README.
- `studio/jobs/`: DealDock job records (briefs, storyboards, story files, voice requests); media is not included.
- `skills/`: agent skills used with this workspace (`video-production`, `higgsfield-flow`).
- `AGENTS.md`: workspace rules for coding agents.

## Quick start
```powershell
cd studio
npm ci
npm run lint
npm run check -- out/diagnostics/check.mp4
npm run dev    # http://localhost:3100
```

API keys go in `studio/.env` (see `studio/.env.example`) and are never committed. Remotion has its own licence terms: see `studio/licenses/remotion-LICENSE.md`.
