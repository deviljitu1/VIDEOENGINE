---
name: video-director-pipeline
description: Run a video request end to end like an AI director (the Higgsfield-style process, done locally). It understands the brief, sets the locks and creative freedoms, studies the references frame by frame, researches, writes concepts, script, storyboard and shot list, routes every shot to footage, motion graphics, stock or AI, builds, edits, runs three motion reviews and QA, and delivers. Use for a new video, reel, ad or promo from an idea, brief, script or reference ("make a reel about X", "remix this reference for Y", "direct a video"). Not for small fixes to an existing edit.
---

# Video director pipeline

**Workspace root:** `<WORKSPACE>`. Every relative path and `.\tools\...` command below runs from there, even when this skill is used from another chat. Pin the brand first: if the user didn't name it, ask. Never mix brands.

Act as the director. Move through the stages in order. Each stage writes a file in the video's plan folder, so work can stop and resume at any point.

Stages marked **GATE** need the user's approval before going on. This is the one deliberate difference from Higgsfield's agent, which runs without asking. The user here wants to approve the plan before anything is made.

Read `AGENTS.md` first. Its client folder, voice, copy, sound and delivery rules apply at every stage. This skill is the order of work. Use the other skills for the craft inside each stage:
- `motion-video-director` for directing taste, the voiceover script format, style boards and the preview loop.
- `video-shotcraft` for product promo shot recipes.
- `opus-motion`, `hyperframes-registry` and RemotionUI for ready-made motion.
- `video-editing-skill` for talking-head cleanup.
- `sound-effects-sourcing` for real recorded sound effects.
- `video-music-selection` for deciding whether music fits, researching relevant internet or Instagram Reels tracks, confirming an unresolved choice, and preserving supplied voice/audio while integrating the chosen soundtrack.
- `reverse-any-video` when the user wants a reference rebuilt as an editable project.

## Folders and files

Plan files go in the brand's `brands/<slug>/notes/plans/<video-slug>/` folder (brand profiles, strategy and content plans live in `brands/<slug>/`; only the video code lives in `motion-studio/src/clients/<slug>/videos/`). Find the client with `.\tools\clients.ps1 find "<words>"`, and ask if it is unclear. Create the real video folder (`.\tools\clients.ps1 new-video`) only after the storyboard is approved, then move the plan files into it.

| Stage | File |
| --- | --- |
| 1 Brief and contract | `brief.md`, `contract.json` |
| 2 Reference study | `analysis/reference.md`, `analysis/energy.json`, `analysis/frames/` |
| 3 Research | `research.md` |
| 4 Concepts | `concepts.md` |
| 5 Script | `script.md` |
| 6 Storyboard | `storyboard.html`, `shotlist.json` |
| 7 Look lock and assets | `assets/`, `assets/ai/prompts.md`, `notes/credits.md`, `notes/budget.md` |
| 8 Build | source code and shot renders |
| 9 Edit, sound, reviews | Frameforge timeline, `notes/motion-reviews.md`, `exports/` |
| 10 QA and delivery | `notes/qa.md` |

## 1. Brief and contract

Write `brief.md` from the request, the brand's `brands/<slug>/CLIENT.md`, `client.json` and `strategy/` files, the files in `VIDEO/<Client>/<Project>/`, and, when the video came from the content head, its script in `brands/<slug>/pieces/<piece>/script.md` (the script, hooks and facts are already checked; don't rewrite them). Do not ask for anything you can find there.

The brief covers:
- Goal
- Audience
- Platform and format
- Length
- The one message to remember
- CTA
- Voice and language
- Must use
- Must avoid

Then write `contract.json`, which separates what is fixed from what is free:

```json
{
  "locks": [{"what": "music", "scope": "whole video", "value": "reference audio", "because": "user said use the same audio"}],
  "freedoms": ["shot order", "scenes", "camera moves", "text wording within the quote"],
  "references": ["VIDEO/Client/Project/1 Reference/ref.mp4"],
  "hero": "the person in 2 Raw Video, in their own clothes"
}
```

A lock covers only what the user named. If they say "same audio", the audio is locked and everything else stays free. The client's rules are locks too.

Resolve the audio role with `video-music-selection` before choosing a song or timing pictures to it. Music and voiceover are optional. Preserve supplied voice and reference-audio locks. A reference editing style does not automatically authorise copying its song or narrator. Where a new bed would help but is not authorised, include one concrete music choice in the existing plan review: use it, choose different music, or retain existing voice/natural sound/silence. Do not add music while that choice is pending or ask again once it is authorised.

Ask only about choices that change the video and have no sensible default. Ask at most 3 questions, in one message.

## 2. Reference study

When there is a reference, study all of it, not a few thumbnails:
1. Run `.\tools\media-reader\read.ps1 <ref>`. It gives cuts, beats, words and emotion.
2. Extract every frame for short clips, or at least 4 frames per second for longer ones, into contact sheets in `analysis/frames/`. Look at every sheet in order, first frame to last. Correct the automatic cut list against the images, including one-frame flashes.
3. Write per-second notes in `analysis/reference.md`:
   - What is on screen
   - Shot size
   - Camera and subject motion
   - Text (wording, font look, position, animation)
   - Effects (start, peak, end, direction)
   - Transitions
   - Sound events
4. Give each moment a role: intro, identity, action, escalation, contrast, reveal, climax, pause or payoff.
5. Write `analysis/energy.json`: cuts per second, and the times of flashes, shakes, punch-ins, zooms, whips, glitches and music hits. This is the reference's energy. The new video must carry the same energy at similar rates. Generated and built shots come out calmer than real edits, so add the camera moves back in the edit.
6. Note the music: tempo, structure, where the drops and silences are, and how cuts sit on the beat.

**Remix, never copy.** The new video uses the reference's visual language (rhythm, texture, type, transitions, energy) for the user's own subject and story. Never rebuild the reference shot for shot, and never reuse its footage, music or voice unless the user owns it or it is licensed.

With no reference, find 1 to 3 relevant ones (in `VIDEO/_Reference Library/`, the client's `_Reference/` folder, or current Reels and Shorts), watch them properly and pick one. Never claim to have watched something you only saw a thumbnail of.

## 3. Research

Research only as much as the video needs:
- **Topic.** Facts, the audience's real pain points and words, objections. Check the client's research folder first, and save sources.
- **Supplied footage.** Read it with the media reader. List the usable moments with timestamps, plus problems (shake, focus, exposure, audio).
- **Platform.** Hook length, ideal length, safe zones.

Write `research.md`: findings with sources, and what each means for this video. Keep it to one page.

## 4. Concepts (GATE)

Write 2 or 3 genuinely different concepts in `concepts.md`. Each has:
- A working title and a one-line logline
- The central tension or theme, and its setup and payoff. Where a story does not fit (product, lyric or mood edits), use a visual motif and how it develops instead.
- The hook: what is seen and heard in the first 1 to 2 seconds
- The structure and the shot roles
- The look and the main engine (footage edit, Remotion, HyperFrames, AI shots, or a mix)
- Which reference techniques it borrows, and why it should work (linked to the research)
- Effort, cost and risk

Recommend one. Wait for the user's choice or changes.

## 5. Script (GATE)

Write `script.md`:
- The supplied voiceover retained as the timing anchor, or a paste-ready script with delivery cues only when a new voiceover is requested
- Minimal on-screen text, with no em or en dashes
- A beat table: line, what is seen, on-screen text, sound, estimated time
- The caption and hashtags for social

Check every claim: no invented results, prices or testimonials. If there is a voiceover, the user approves a voice sample, then the edit is timed to the final recording.

## 6. Storyboard and shot list (GATE)

Turn the script into shots. Each visual matches the words spoken at that moment, with a new shot or a clear change every 1 to 2 seconds unless the plan wants stillness. Place the reference's energy events (from `energy.json`) on the new beats.

`shotlist.json` holds one entry per shot:

```json
{"id": "S03", "start": 4.2, "end": 6.0, "role": "escalation", "vo": "Brand loved it",
 "visual": "Phone screen, hearts rise over the reel", "camera": "push in 10 percent over 1.8 s",
 "source": "motion", "engine": "remotion", "location": "L1", "text": "", "sfx": "soft pop on hearts",
 "energy": ["punch-in at 5.1"], "transition_in": "match cut", "status": "todo"}
```

`source` decides how each shot is made. Prefer them in this order:
1. `footage`: a supplied clip and timestamp
2. `motion`: Remotion or HyperFrames
3. `still`: an image with a camera move in the edit
4. `stock`: licensed stock, with its link
5. `screen`: a screen recording
6. `ai`: a generated clip or image, only when the shot needs new action that nothing else can give

Make `storyboard.html` from `storyboard-template.html` in this skill's folder: one card per shot. Use footage stills, quick Remotion stills or sketches as frames.

Show the storyboard. Wait for approval or changes.

## 7. Look lock and assets

Get the material for every shot. Then lock the look before making many shots:
- **Hero keyframe.** For any character or person who appears in built or generated shots, make one accepted keyframe or reference sheet first, then reuse it in every later shot. The hero keeps their own clothes in every shot unless the user asks otherwise.
- **Location plates.** For each new location, make one location-only image with no people in it, and reuse it for every shot in that place. Check each plate for stray people before accepting it.
- **Style frame.** Make one still per look and compare it with the reference frames it serves (light, palette, medium). Fix it before making any video from it.

For AI-generated images and clips:
1. **Prompt in blocks.** Cover what just happened, the intention, the start and end state, which reference image owns what (identity, location, style), the layout, one main action, the camera move with its size and limit, light and materials, and continuity locks (face, clothes, props). Write concrete, visible instructions, not piles of adjectives.
2. **Budget first.** Check the price before generating. Write the planned jobs and a total cap in `notes/budget.md`, and get the user's OK for any paid generation. No bulk paid generations without approval.
3. **Test one, then the rest.** Make one test of each kind of shot, inspect it, then generate the others. Allow at most 2 retries per shot.
4. **Check every generated clip.** Look at a frame every 0.5 s for broken hands, merging props, identity drift and stray text. Mark the bad ranges and never place them in the edit.
5. **Protect people and clients.** Never upload private client material, real DMs or faces unless the user approves. Never show AI people as real customers.
6. **Save the paperwork.** Keep each prompt next to its output, and list every asset with its source and licence in `notes/credits.md`.

**Never change faces with code.** Do not paste, warp, swap or retouch faces locally. Fix a face by regenerating the shot or by using other footage. Code may move, grade, time and composite whole shots and add separate graphics.

## 8. Build

Build shot by shot from `shotlist.json`, updating each `status`:
- **Footage:** cut, speed, crop and grade in Frameforge or FFmpeg.
- **Motion:** Remotion in `motion-studio/` or HyperFrames in the video folder. Render as transparent WebM when it overlays footage.
- **Text:** plan the wording first and add it as a separate final layer. Check the font loads and every character renders.
- **Previews:** check each shot with a quick still or a low-resolution preview before any full render.
- **Renders:** keep render workers at 2 or fewer. If a render fails, find the cause and fix it before starting it again.

## 9. Edit, sound and three motion reviews

1. Assemble in Frameforge, importing motion renders with `POST /api/motion/sync`.
2. Lock the picture to the supplied or approved voiceover when present. For music-led footage, use the chosen track's phrasing and relevant beats without changing supplied audio locks or the approved editing style.
3. Add music only when requested or approved through `video-music-selection`. Preserve voice-only, natural-sound, existing-soundtrack and silent choices. Keep approved music, voice and effects on separately editable tracks; duck music under speech. Use real recorded music and sound effects only, never synthesized ones. Put sound effects on relevant visual actions.
4. Mix voice first. Hold the CTA long enough to read.

Run three reviews, once on the plan before building and again on the rendered edit. Write them in `notes/motion-reviews.md`:
1. **Timing and rhythm.** Entrances, pauses, speed changes, cuts on beats and words, transition start, peak and end.
2. **Space and continuity.** Movement direction, camera paths, subject scale and framing across cuts, and the hero's look staying consistent.
3. **Detail and energy.** Did the reference's energy come through (compare with `energy.json`)? Check easing, texture, text motion, transitions and sound accents at full size.

These are your own checks, not extra paid takes or approval rounds. Keep a decision unchanged when it is already right.

Export one MP4 named `<Client>-<Video>-vN.mp4`.

## 10. QA and delivery (GATE)

1. Run `.\tools\media-reader\read.ps1 qa <final.mp4>`.
2. Look at frames covering every second and listen to the whole mix.
3. Check against the brief, `contract.json`, the storyboard and the client rules:
   - Hook in the first second
   - Text inside the safe zones, with no typos or dashes
   - Correct logo and colours
   - No black frames, repeated frames or glitches
   - No placements from bad ranges
   - Sound check passes: run `python content-head/tools/sound_check.py <final.mp4> --vo <vo> --music <bed> --sfx <sfx bus> --platform <p>` (rules and fixes in `content-head/playbooks/sound-check.md`: -14 LUFS, true peak, clipping, voice over music and SFX, dead air, ending). Any FAIL is fixed and re-checked before delivery.
4. Write `notes/qa.md` with what was checked, the sound-check table and any open issues.
5. Deliver:
   - Copy the export to `data/exports/`.
   - Run `.\tools\clients.ps1 sync`.
   - Update `client.json`, `CLIENT.md` and `CLIENTS.md`.
   - Tell the user what was spent, what was reused and what was newly made.
6. Show the user the video and wait for feedback. Each round of changes is a new version. Never overwrite an approved one.

## Resuming

When picking up a video, read its plan files in stage order. Continue from the first unfinished stage, and say in one line where it stands. Never redo finished analysis or pay again for a generation that already exists.
