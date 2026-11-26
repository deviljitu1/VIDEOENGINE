# Image style rotation (any brand)

Every image post (carousel, single image, Story image, quote card, product shot) uses the **next unused image style** for that brand, in list order. Image styles and video styles are two separate rotations.

## The master list
The 75 styles are in `image-styles-list.md` (this folder), with the skill that builds each one. List order is the rotation order; neighbouring styles come from different families on purpose. Duplicates and web-only looks were left out (listed at the top of that file).

## Where each brand's position lives
- **A brand with its own sheet** (`content.sheetTabs.imageStyles` set in client.json): use that tab's Status column. The next style is the row marked **Next up**. Set **In progress** when the build starts, **Done** (round, piece, date, file path) at delivery, then mark the next unused row **Next up**.
- **Any other brand:** `brands/<b>/plan/image-style-rotation.md`. Create it when it's missing:
  ```
  # <Brand>: image style rotation (round 1)
  | Style # | Style | Piece | Date | Status |
  ```
  The next style is the lowest style number not yet in the table for this round.

## Rules
- The style gives the **layout and type system**. Colours, fonts and logo always come from the brand (`brands/<b>/brand/`, `strategy/brand-voice.md`). Never ship a specimen's demo colours or demo content.
- A style that doesn't fit the format asked for (for example a 16:9 card when the user wants a 4:5 carousel) is skipped for this piece, noted "skipped: <reason>", and stays unused for the round.
- A style that clashes with the brand's rules is skipped the same way.
- huashu-design specimens ship with demo bird stickers under the PolyForm Shield licence: never use those stickers in a real post.
- Only images the brand owns, free-licence stock (log the source) or code-drawn art. No paid image APIs.
