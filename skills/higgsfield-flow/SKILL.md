---
name: higgsfield-flow
description: Produce a finished AI-generated video the way Higgsfield does, as one fixed sequence of stages - intake, plan and cost, style anchor, character/location/prop sheets, script, storyboard and shot plan, voice, clip generation, review and remakes, assembly, captions, QC, delivery - using the Higgsfield MCP tools, with an editable job record in the VIDEO ENGINE studio. Use when someone asks for a Higgsfield video, "the Higgsfield workflow/process", an AI-generated story, ad, explainer, faceless, UGC or character-episode video made scene by scene, or the DealDock HF episodes (HF E1-E6, HF B, HF V). Not for pure motion graphics with no generated footage (use video-production / Remotion), single one-off clips, or editing existing footage only.
---

# higgsfield-flow

Produce a video through Higgsfield's own stage-by-stage pipeline, in order, without skipping stages.

**Core rule: the exact flow lives on the Higgsfield server, not in this file.** Higgsfield publishes a bundled workflow (a SKILL.md, references and sandbox scripts) for each production type and updates them (faceless-video was v2.4 on 21 Nov 2026). Always load the live one with `get_workflow_instructions({workflow})` and follow it word for word. Its rules override this file wherever they differ. This file decides which workflow to load, keeps the stages in order, enforces cost approval and keeps the local record. Never paste a Higgsfield workflow into this skill or the repo as a copy.

## Step 0: route to the right Higgsfield workflow

The Higgsfield server instructions say to call `get_workflow_instructions()` with no argument before any multi-step video, to see the current list. Then pick:

| The request | Load workflow | Shape of its flow |
|---|---|---|
| A story film or ad where characters act and talk; an episode with a recurring cast (Biscuit, Coach Bruno…) | `drama-ads` (only when the user chose `/drama-ads` or names this flow) | plan → script → viewer plan → reference sheets → clips round 1 → round 2 and remakes → assembly → look check → captions → deliver |
| A narrated, faceless explainer, history, kids or picture story with no on-camera presenter | `faceless-video` | intake → style anchor → asset roster → script and block plan → blocks → voiceover (`narration`) → clean master → captions → (thumbnail) → deliver |
| Creator-style UGC: review, unboxing, try-on, tutorial, website tour | `ugc-video` | format → creator and product refs → script → shots → assembly |
| Many versions of one existing 4–30 s ad | `ad-multiplier` | |
| Dub a creator's own video into other languages | `creator-dub` | |
| Join existing clips, add music, burn captions | `video-montage` | |
| A thumbnail or cover | `thumbnail-generation` | |
| A consistent character reference sheet (only when asked for) | `character-sheet` | |
| A named slash preset (`/katana/...`, `/shorts`, `/genjutsu`…) | `get_preset_instructions({preset})` first | |

If nothing fits, use the generic sequence below with ordinary `generate_image` / `generate_video` / `generate_audio`, and say that no bundled workflow covered it.

When a workflow's own SKILL.md names references or scripts, read them with `get_workflow_bundle_file` before the stage that needs them. Large results get saved to a file: read every part of the file before acting.

## The stage sequence (every production, in this order)

Each stage produces something checkable before the next one starts. A loaded workflow may split, merge or rename stages. Follow its version and keep the record below.

1. **Intake.** Ask only for missing facts, in one round. Restate what the user already gave as a statement, not a question. Typical gaps: type/format, style, duration, aspect, subtitles yes/no, topic or script source, voice. In this workspace, respect `AGENTS.md`: once a brief exists, choose the creative direction yourself and don't ask the user to pick styles. Never invent a product claim.
2. **Plan and cost.** Write a short plan: the number of references, clips and audio takes. Price it with the workflow's pricing call (for example `get_drama_ads_config`, `estimate_video_cost`, `estimate_image_cost`, `estimate_audio_cost`) and check `balance`. **Nothing paid goes out without the user's explicit yes to a named count and credit total.** Ask with two options: `Approve <stage> · <N> jobs ≈ <Z> credits` and `Stop`.
3. **Style anchor.** Build one style key from reference images. Reuse it byte-for-byte in every later prompt; it is the consistency mechanism.
4. **Asset roster.** Make character, location and prop sheets in batches (`generate_image_batch`, at most 12 per call, then `jobs_wait`). Each recurring character gets one locked sheet. Later variants attach the first sheet as a reference.
5. **Script.** Write the skeleton first (hook → build → turn → payoff), then the lines. Keep one idea per block and one through-line object or character. For ads, the story turns on the real product, with only true features shown.
6. **Storyboard and shot plan.** Break the script into blocks or clips with exact seconds. Each shot gets size, angle, action, who is on screen, the references it carries and the line under it. Add the viewer plan: every point a first-time viewer must understand, tied to the one shot that proves it. Run the workflow's validator (`checks.py`, `validate_*.py`) in `sandbox_exec` where it has one.
7. **Voice.** Lock one voice per narrator or character for the whole film. For narrated formats, generate narration before the clips so the picture can be cut to it. Measure each take's length against its window, and retry rather than time-stretch.
8. **Generate clips.** Send the first call of each model alone, then wait for it and check it. Then batch the rest (`generate_video_batch`, one indexed item per block). Save every job id to `jobs.json` the moment it returns. Report progress after each `jobs_wait`: `<stage>: K of N done · ~M min left`.
9. **Review and remakes.** Watch every clip: frames at cuts, character consistency, aspect, audio present, no unwanted lip-sync or speech. Fix failures with the workflow's retry ladder. A remake is a new paid stage, so it needs its own approval with a price.
10. **Assembly.** Join the clips into one immutable clean master with the workflow's assembler (sandbox), using hard cuts at measured seams. Lay music and narration at their timeline, and set loudness last. *Local option:* when the user wants editable source, or the video mixes generated clips with motion graphics, download the clips into `studio/public/jobs/<slug>/` and assemble in Remotion instead (see Local finishing).
11. **Captions.** Only when asked for. Burn them with the workflow's caption scripts (`video-montage`) from the clean master, never hand-timed.
12. **QC.** Run the workflow's final checklist. In this workspace, also run `npm run qa -- <file>` from `studio/` on the downloaded final (decode, true peak, loudness, contact sheet) and review frames at every cut. Never claim you listened to audio that you only measured.
13. **Deliver.** One final MP4. Report its path, duration, aspect, what each stage cost (`spent X of ≈ Y credits`), any remade or skipped clip, and the labels it needs.

## Gates and money

- In ask mode, each paid stage ends the turn with its approval question. The next turn starts with `jobs_wait` for anything still running, then checks results, then acts on the answer. A reply that isn't a plain yes is a change request: apply it, re-price, and ask again.
- Hands-off mode applies only if the user explicitly asks for no stops, and only within the credit total they approved.
- Use free or unlimited generations only when the user says so.
- Never upload real people's faces, real DMs, customer data or voices without consent. Higgsfield's terms allow training on uploads.

## Local record (VIDEO ENGINE workspace)

Create `studio/jobs/<slug>/` (`npm run job:new -- <slug>` from `studio/`) and keep it current at each stage:

| File | Filled at stage | Contents |
|---|---|---|
| `brief.txt` | 1 | The user's request, in their words |
| `plan.json` | 2 | Workflow used and version, counts, quoted and approved credits per stage |
| `storyboard.json` | 5–6 | Blocks or clips with start/end seconds, shots, lines, references, viewer-plan points |
| `assets.json` | 3–4, 8 | Every generated or supplied asset: Higgsfield job/media id, model, prompt file, licence/terms, consent, AI-label need |
| `jobs.json` | 4, 7, 8 | Every job id the moment it returns, with its status |
| `outputs/` | 10–13 | Final MP4 plus `.qa.json` and contact sheet (ignored by Git) |

Large media goes in `studio/public/jobs/<slug>/`, which Git doesn't track.

## Local finishing in Remotion (optional)

Use this when the user wants editable source, the video mixes generated footage with UI demos, kinetic text or data cards, or Higgsfield assembly would need an edit it can't do.

1. Download the approved clips and takes into `studio/public/jobs/<slug>/`.
2. Build a scene-specific composition (follow `video-production` and `remotion-best-practices`), register it in `studio/src/JobCompositions.tsx`, and keep frame-driven timing taken from `storyboard.json`.
3. Render, then run `npm run qa`. Fix the issues it finds and render again.

Voice options for local finishing: ElevenLabs (`npm run voiceover`) for final commercial narration on a paid plan, or the free local Kokoro voice (`npm run voice:local`) for drafts. Check each voice model's licence before paid use.

## Labels and rights

- AI scenes: switch on Instagram's "AI info" label where footage looks realistic, and caption "AI-generated scene · fictional character". Characters never give testimonials.
- UI shown on screen must be real, on labelled example data. Don't let AI draw product UI.
- Use no brand, IP or studio names, real people or copyrighted characters in prompts.
- Confirm commercial rights and watermarking for the account's Higgsfield plan before client use.

## DealDock episodes

`DealDock Content/01-source-plans/dealdock_phase_2_production_pack.md` §2 has the cast, locations and eight episode shot lists (`HF E1–E6`, `HF B`, `HF V`), and `B-roll BR-01–17`. Route character episodes to `drama-ads` and B-roll to ordinary generation. Use the pack's shot lists as the script and storyboard input to stages 5–6; don't skip the stages. The open product-truth gaps in `DealDock Content/DealDock-Content-Analysis.md` §4 still apply.
