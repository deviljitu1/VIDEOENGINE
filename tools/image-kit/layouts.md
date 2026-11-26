# image-kit slide layouts

Patterns for `slides.html`, adapted from TheCraigHewitt/skills (`references/slide-layouts.md`, MIT) and made brand-neutral. `base.css` gives the structure. The piece's own `brand.css` sets the brand's colours, fonts and sizes as variables. Never put inline colours in a slide.

## File skeleton
```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="base.css">    <!-- copied from <WORKSPACE>/tools/image-kit/ -->
<link rel="stylesheet" href="brand.css">   <!-- this brand's tokens: --bg --ink --accent --muted --alt --font-* (+ any @import of its fonts) -->
</head><body>
  <div class="slide"> … </div>
</body></html>
```
Render it with `node <WORKSPACE>/tools/image-kit/render.mjs --slides slides.html --out publish --w 1080 --h 1350 --pdf`.

## Rules for every slide
- One idea per slide. Headline ≤ 12 words, body ≤ 30 words.
- One accent element per slide. If there's a kicker, that is the accent.
- A footer on every slide except the cover: the handle on the left, `03 / 07` on the right.
- Text stays ≥ 28 px at 1080 wide (render.mjs fails below that). Keep it out of the platform's crop zones (`content-head/platforms/<p>/specs.md`).
- Made-up examples carry `<span class="example-tag">Example</span>`.

## Cover (slide 1, the hook)
```html
<div class="slide slide--invert stack gap-md">
  <span class="kicker">Topic</span>
  <div class="grow stack center gap-md">
    <h1 class="title title--xl">The hook that earns the swipe</h1>
    <p class="body">One line of promise.</p>
  </div>
  <div class="swipe"><span>→</span><span>Swipe</span></div>
</div>
```

## Statement
```html
<div class="slide stack gap-md">
  <span class="kicker">Step 01</span>
  <div class="grow stack center gap-md">
    <h2 class="title">The one point this slide makes</h2>
    <p class="body body--muted">Supporting line.</p>
  </div>
  <div class="slide__footer"><span>@handle</span><span>02 / 07</span></div>
</div>
```

## Big stat
`<div class="stat">88%</div>` + `<p class="body">of … (source)</p>`. Name the source on the slide.

## Numbered steps (2–4)
`.steps > .step > .step__num + .step__text`

## Quote
`<span class="quote__mark">"</span><p class="quote">Line with one <span class="accent">accent</span> word.</p>`

## Comparison
`.compare > .compare__col (+ .compare__col--win) > .compare__label + .body`

## Image + caption
`<img class="illus illus--grow" src="images/04.png" alt="">`. Use only images the brand owns, free-licence stock (log the source), or code-drawn art. No paid image APIs.

## CTA (last slide)
`slide--invert`: one action only (save, send to someone, comment WORD, follow).
