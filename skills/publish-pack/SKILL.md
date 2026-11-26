---
name: publish-pack
description: Turn a finished piece for any brand into a ready-to-post pack for the platform in scope, so the user only copies and posts. A pack has the slot and time, the caption or post text, first comment, alt text, tags, labels, the platform's settings checklist and after-posting steps. It also updates the calendar and the ideas log. Use for "/publish-pack <piece>", "get this ready to post on Instagram", "post pack", "what do I post today".
---

# /publish-pack

Start with the scope from the content-head router. Use one brand and the platform(s) named. If none is named, use the platform the piece was made for. B = `<WORKSPACE>\brands\<slug>`; CH = `<WORKSPACE>\content-head`.

**Input:** a folder in `B/pieces/`, or "next" (the oldest piece that's built or checked but not posted).

**Read:**
- the piece's `script.md` or `post.md`
- `B/strategy/brand-voice.md`, `posting-playbook.md`, `offer-and-claims.md`
- `B/platforms/<p>/account.md`
- `CH/platforms/<p>/checklist.md`, `specs.md`, `formats.md`

## 1. Is it ready?
- **The file:** it exists and matches specs.md (size, length, aspect ratio). Get video length with ffprobe.
- **Safe zones:** text sits inside the safe zones. Look at 2–3 stills or the poster.
- **Sound (video):** a `sound-check.json` with result PASS exists next to the export. If not, run `CH/tools/sound_check.py` first (`CH/playbooks/sound-check.md`).
- **Facts:** the fact-check verdict is READY. News older than 72 h needs a new angle or gets dropped.
- **Labels and decisions:** the labels and open decisions are respected.

If anything fails, stop and list the fixes.

## 2. Write `post-pack-<platform>.md` in the piece folder
```
# Post pack: <title> · <Brand> · <Platform>
Status: ready to post · Market: … · Slot: <Day DD Mon>, <window> = <time tz1> (<time tz2>) · Urgency: … · Funnel: …
File: <path> · Length/size: … · Cover/thumbnail: …

## Post text (copy everything inside the block)
<written to the platform's rules in CH/platforms/<p>/checklist.md: keyword or hook first, hashtag rules, length, link rules>

## First comment / reply (post it yourself)
## Alt text
## Tags, collabs, mentions (only real ones)
## Settings to tick (from the platform checklist: labels, cover, audience, sharing options, Trial Reel yes/no and why)
## After posting (first hour): reply to every comment; paste them into chat for drafts
## Done when: tell Claude "posted <date> <link>"
```
Copy the pack (and the media file, if small) to `<WORKSPACE>\VIDEO\<Brand>\_Content\2 Ready to Post\<Platform>\<YYYY-MM-DD>_<slug>\`.

For video: export a cover frame at the most readable moment with ffmpeg (`ffmpeg -ss <t> -i video.mp4 -frames:v 1 -q:v 2 cover.jpg`), then send it to the user with SendUserFile.

## 3. Trackers
- Calendar (sheet or `B/plan/calendar.csv`): status `ready to post`, slot, window, and the piece folder path relative to ROOT.
- When the user says it's posted (in any words: "posted", "it's live", a link):
  - calendar: status `posted`, posted date, link
  - ideas log: `posted YYYY-MM-DD`
  - a new row in `B/analytics/metrics.csv` (numbers blank until the analytics review)
  - DNA rows for the piece: status `posted`; an experiment row for it: Confidence `running`, with the posted date
  - move the pack folder from `2 Ready to Post/<Platform>/` to `_Content/_Archive/posted/`
  - run `python CH/tools/status.py <slug>`

## 4. Report (short)
The slot, the post-text block, the first comment and the settings to tick. Claude never posts.
