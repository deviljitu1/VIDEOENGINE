# Video production workspace

Read `studio/README.md` for commands. Work in `studio/`. This workspace is a reusable Codex-assisted Remotion production system, not an unattended text-to-video service.

Until the user supplies an idea, create only explicitly labelled technical test artifacts. Never invent a campaign or product concept during setup.

When an idea is supplied, independently choose audience assumptions, hook, narrative, art direction, aspect ratio, duration, typography, animation, transitions, music, SFX, voiceover and captions. Ask only for essential facts that cannot be inferred. Do not ask the user to pick styles or sounds. Respect supplied branding and assets; never invent claims or product functionality.

Use the `video-production` skill at `~/.codex/skills/video-production/SKILL.md`, plus the official `remotion-best-practices` skill. The installed `explainer-*` skills are optional creative references, not mandatory styles or alternate rendering engines. Use Remotion for the final render. Their optional approval/pick-a-track steps do not override the user's instruction to make creative decisions and finish rendering.

Create a separate `studio/jobs/<slug>/` record for each idea and keep assets under `studio/public/jobs/<slug>/`. Keep a storyboard with frame timings, source/asset licence manifest, editable source, output MP4, representative frame checks and measured audio QA. Verify each external asset's current licence before use; do not assume a repository licence covers its media. Do not put restricted stock files in reusable source packages.

Use frame-driven deterministic animation. Prefer scene-specific components and intentional motion over filling a fixed template. Keep all `remotion` and `@remotion/*` packages on the same version. Add 3D, speech/transcription or other heavy dependencies only when a brief needs them.

Attempt and inspect a playable MP4; code or a storyboard alone is insufficient. Review frames at cuts and major events, decode-check the MP4 and measure audio/clipping. Distinguish measured QA from actual listening; never claim an audio audition that did not happen. Fix issues and re-render. Do not commit or push unless asked.

Secrets stay in environment variables or ignored `.env` files. Never print key values or embed them in browser props, manifests or source. `npm run elevenlabs:check` is read-only. Paid generation waits for a real brief.
