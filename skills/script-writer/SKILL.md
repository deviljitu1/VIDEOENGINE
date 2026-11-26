---
name: script-writer
description: 'Write the script or post for one chosen idea, for any brand, in the native format of the platform in scope, such as a Reel or short-video script with a paste-ready voice-over block, an Instagram carousel, an X post or thread, a Threads post, or a LinkedIn post. It always writes 3 hooks, then runs fact-checker and audience-panel in parallel before handing over. Use for write the script for an idea, write a LinkedIn post about a topic, make a carousel, or an X thread.'
---

# /script-writer

Start with the scope from the content-head router. Use one brand. Write for the platform the idea belongs to, or the one named. If neither is clear, ask. B = `<WORKSPACE>\brands\<slug>`; CH = `<WORKSPACE>\content-head`.

**Read first:**
- `B/strategy/brand-voice.md`, `audience.md`, `offer-and-claims.md`
- `B/platforms/<p>/account.md`
- `CH/platforms/<p>/formats.md`, `specs.md`, `checklist.md`
- `CH/playbooks/formats-and-hooks.md` and `rules.md`

## 1. Folder
Create `B/pieces/YYYY-MM-DD_<slug>/`. A video gets `script.md`. A text or carousel piece gets `post.md`. Set the ideas-log row to `scripted`. Read `B/strategy/rejected-and-preferences.md` first and follow it.

## 2. Write (native to the platform, never a copy of another platform's version)

### Video (Instagram Reel, short)
- Follow the script spine in formats-and-hooks.md. Length per `CH/platforms/<p>/formats.md`, usually 35–55 s spoken.
- Write **3 hooks** (H1, H2, H3) from different formulas.
- Deliver a paste-ready voice-over block, for ElevenLabs v3 with audio tags (`[serious]`, `[curious]`, `[short pause]`…), with the voice settings from the brand's `CLIENT.md`. Respect the brand's voice rules (some forbid founder voices or clones; a free-tier AI voice may not be cleared for posting).
- Also write a plain read-aloud copy (no tags) to `VIDEO/<Brand>/_Content/0 Record Voice/<piece>/script-to-record.md`, telling the user to drop `vo.mp3` there and say "voice for <ID> is done". Then run `python CH/tools/status.py <slug>`.
- Add a picture plan per line, in the next rotation style (`CH/playbooks/video-styles.md`).
- Text stays out of the platform's unsafe zones (`specs.md`).

### Carousel
- 6–10 slides: a hook slide, one idea per slide, a save or send CTA.
- Slide text plus a visual note for each slide.
- Size per specs.md.

### X post or thread / Threads post
- Follow the X pack. A single post must fit the character limit in specs.md, counting the link.
- A thread is 5 posts or fewer, and each one stands alone.
- Write 3 opening-line variants.

### LinkedIn post
- Follow the LinkedIn pack: the first lines work in the preview, then short paragraphs, then a real question or next step.
- A document carousel if formats.md says it fits.
- Write 3 opening-line variants.

### Every piece also gets
- A facts table: claim, source link, [label], date.
- A caption or alt text where the platform uses it.
- The labels the piece needs (AI info, paid partnership).
- Notes on music or rights.

## 3. Check (in parallel, one message)
- `fact-checker` on the file. Give it the brand's offer-and-claims path.
- `audience-panel` on the file. It uses the personas in `B/strategy/audience.md`.

If an agent isn't registered, use `general-purpose` with "Read `CH/agents/<name>.md` and follow it for brand=…; file=…".

Then:
- Apply every FIX FIRST line.
- Take the panel's hook pick, unless you can argue otherwise.
- Log the panel's verdict in `B/plan/panel-log.md`.
- **Content DNA:** add one row per platform version to `B/plan/content-dna.csv` (columns and values in `CH/playbooks/content-dna.md`), variant `main`.
- **Experiment:** if a runner-up hook will be tested (an Instagram Trial Reel, or a second X post on another day), add a `planned` row to `B/analytics/experiments.md` *now*, before anything is posted: what is tested, the hypothesis, A and B word for word, the metric and window from `CH/platforms/<p>/metrics.md`. Add a DNA row with variant `B` for it.
- Mark the file `Status: ready to record` (video) or `Status: ready to post` (text). Set the ideas-log row to `checked`.

## 4. Hand over
- **Video:** give the paste-ready voice-over block and the hook choice. Nothing gets built until the user sends the MP3 (then `/make-video`).
- **Text and carousel:** go straight to `/publish-pack`.
