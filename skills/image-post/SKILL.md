---
name: image-post
description: The one routine for every brand's still image content - Instagram carousels, single image posts, Story images, LinkedIn document (PDF) carousels, X / LinkedIn quote or data cards and product shots. It runs a fresh topic, the slide copy with 3 cover hooks, checks, the image style rotation (75 styles), the build with huashu-design / image-kit / poster-hero / card-twitter / mockup-device-3d, a render with text checks, and delivery. Use for "make a carousel for <brand>", "image post", "LinkedIn carousel", "quote card", "Story image", "next post".
---

# /image-post

ROOT = `<WORKSPACE>` (the workspace folder). B = `ROOT/brands/<slug>`. KIT = `ROOT/tools/image-kit`. Start with the content-head router (`ROOT/content-head/skills/content-head/SKILL.md`): brand and platforms are pinned before anything else.

## Formats
| Asked for | Canvas | Output |
|---|---|---|
| Instagram carousel | 1080×1350 (4:5), up to 20 slides; 6–10 is the usual range | `slide-NN.png` |
| LinkedIn document carousel | same 1080×1350 slides | `carousel.pdf` (render with `--pdf`) |
| Single image post | 1080×1350 | one PNG |
| Story image | 1080×1920, text out of the top ~250 px and bottom ~340 px | one PNG |
| X / LinkedIn card | 1600×900 or 1200×675 | one PNG |
Check the current numbers in `ROOT/content-head/platforms/<p>/specs.md` before building.

## Steps
1. **Topic.** No idea chosen yet: run `/content-radar` for the platform in scope. Use the idea's row in `B/plan/ideas-log.md`. Relevance test: would the brand's **buying** audience (`B/strategy/audience.md`) care?
2. **Copy.** Run `/script-writer` in carousel / post mode: 3 cover hooks, one idea per slide (headline ≤ 12 words, body ≤ 30), a save-or-send reason, one CTA, the caption with the search phrase in its first line. It runs fact-checker + audience-panel. Every number names its source on the slide; made-up examples are tagged "Example".
3. **Style.** Take the next unused image style for this brand (`ROOT/content-head/playbooks/image-styles.md`). Tell the user which one and mark it In progress. If it doesn't fit the format, skip it with a reason and take the next.
4. **Build** in `B/pieces/<YYYY-MM-DD_slug>/` (`slides.html`, `brand.css`, `images/`):
   - **huashu-design styles:** start from the specimen named by the Style ID (`~/.claude/skills/huashu-design/assets/style-specimens/<family>/<NN>-<name>.html`, plus `xhs/_kit/` for the xhs family). Keep its layout and type system; swap in the brand's colours, fonts, logo and real content. Follow huashu-design's own module for that family (`references/modules/xiaohongshu.md` for xhs). Never keep the demo bird stickers.
   - **image-kit-editorial:** copy `KIT/base.css`, write `brand.css` with the brand's tokens, author slides from `KIT/layouts.md`.
   - **poster-hero / card-twitter / mockup-device-3d:** follow that skill; size to the format above.
   - Brand tokens come from `B/brand/` and `B/strategy/brand-voice.md`. Missing tokens: ask once, and save the answer in `B/brand/tokens.md`.
5. **Render and check.**
   - Every style: `node KIT/render.mjs --slides <piece>/slides.html --out <piece>/publish --w <W> --h <H> [--pdf]`, with each frame as a `.slide`. For huashu xhs pages you may use its `scripts/xhs_render.py` instead.
   - The render fails on text under 28 px (at 1080 wide) or text outside its slide. **Fix and render again; never deliver a failing render.**
   - Look at `publish/sheet.png`: same header, colours and type on every slide; neighbouring slides change composition; the cover reads at one-third size in the feed.
6. **Deliver.** Copy `publish/` into `ROOT/VIDEO/<Brand>/_Content/2 Ready to Post/<Platform>/<piece>/`. Send the sheet and the cover with SendUserFile. Mark the style Done (round, piece, date, path). Set the ideas log to `built` and add a calendar row.
7. **Next.** Run `/publish-pack` for the platform in scope (alt text per slide, caption, first comment). Then run `python ROOT/content-head/tools/status.py <slug>`.

Claude prepares the files; the user posts. No paid image APIs: use the brand's own images, free-licence stock with the source logged, or code-drawn art.
