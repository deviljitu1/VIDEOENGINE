---
name: idea-bank
description: Plan new content ideas for any brand that never repeat an earlier one, scoped to the platforms asked for. It can also update an idea's status or list ideas. It checks every idea against the brand's ideas log, rotates pillars, formats and hook formulas, and respects the brand's caps. Use for "/idea-bank", "10 Instagram ideas for <brand>", "LinkedIn post ideas", "mark G5 posted", "list scripted ideas".
---

# /idea-bank

Start with the scope from the content-head router (`<WORKSPACE>\content-head\skills\content-head\SKILL.md`): one brand, the platforms named, or ask. B = `<WORKSPACE>\brands\<slug>`.

The memory is `B/plan/ideas-log.md`, one row per idea ever planned. Its columns are: ID | Title | Platform | Pillar | Format | Hook formula | Angle key | Main source | Status | Added. Read all of it every time. Never delete rows. Also read `B/strategy/rejected-and-preferences.md` (never re-suggest a rejected angle; follow every preference) and `B/plan/content-dna.csv` (the near-repeat rule in `ROOT/content-head/playbooks/content-dna.md`).

| Command | Does |
|---|---|
| `/idea-bank [n] [platform] [focus]` | A new batch of n ideas (default 10) for the platforms in scope |
| `/idea-bank mark <ID> <status>` | Changes the Status cell (idea, scripted, checked, built, posted YYYY-MM-DD, dropped), and the status column of its `content-dna.csv` rows. When the user drops an idea with a reason, also add it to `rejected-and-preferences.md` |
| `/idea-bank list [status] [platform]` | Prints the filtered rows |

## New batch
1. **Load what exists.** Read the ideas log and the titles of the folders in `B/pieces/`. Count pillars, formats, hook formulas and capped topics (the caps are in `B/strategy/pillars.md`).
2. **Set the mix.**
   - Follow the shares in `B/strategy/pillars.md`.
   - Use at least 5 pillars or sub-topics and at least 5 formats (`ROOT/content-head/playbooks/formats-and-hooks.md`), no format more than twice.
   - Put the least-used pillars and formats first.
   - Use only formats that work on the platform in scope: check `ROOT/content-head/platforms/<p>/formats.md`.
3. **Find fresh material.**
   - The brand's research: `content.researchVault`, `B/research/`, and today's radar in `B/plan/radar/`.
   - If the radar is missing or older than 3 days, run a quick WebSearch for that platform's news.
   - Open every source. Never invent a stat.
4. **Generate about 1.5×n ideas, then cut.** Drop anything that fails a no-repeat check in formats-and-hooks.md, matches a rejected line, is a DNA near-repeat, breaks a cap or the mix, or scores Proof or Relevance 2 or less (`playbooks/scoring.md`). If fewer than n survive, find more material. Never pad the batch.
5. **Write each idea:**
   ```
   ### <ID>. "<hook / title>"   · <Platform> · <Pillar> · <Format>
   - Teach / beats: <the one lesson, or the beat sheet>
   - Source: <who, date, [label]>   (verify if secondary)
   - Why now / why new: <one line>
   ```
6. **Save.**
   - Use the next unused letter and number series in the log.
   - Write the batch to `B/plan/batches/YYYY-MM-DD_<platform>-<slug>.md`, with a suggested posting order: never two in a row with the same pillar or format, dated items first.
   - Add one log row per idea, status `idea`.
7. **Reply in chat:**
   - a table (ID, title, platform, pillar, format, why new)
   - one mix-check line
   - the items marked verify
   - your recommended first idea, judged across the whole batch

## Mark and list
Edit only the Status cell, or print the rows that match.
