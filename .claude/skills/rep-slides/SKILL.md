---
name: rep-slides
description: Slide-writing rules for @repexplains posts in weeks/<monday>.txt (structure, slide types, which format to pick, self-check). Use when writing or editing any REP slide.
---

# Slide rules

Syntax: CLAUDE.md "Slide types and syntax" and README "Slide syntax". Week files use
`=== MON | kebab-slug ===` headers and `image: <library-name>` lines.

## Pick the format (Dec 17, 2026 to Jan 15, 2027: only these three)
- **The Cut** (4 a week): one muscle, the usual exercises, REP deletes most of them. `[cover]` hero, 1-2 `[cut]` deleted, 1-2 `[cut]`
  kept, one `[sheet]` with how to run it, `[cta]` hero. The number on the cover must equal the exercises deleted.
  Cut standard (owner, Dec 20 2026):
  1. Max 6 slides.
  2. Slide 2 is a `[cut]` deleted with 2 exercises, one of them the lift named on the cover (the most painful deletion).
  3. The comment question goes on the `[sheet]`, under the workout, as `ask:` (an opinion on ONE exercise:
     `ask: Which curl do you **want back?**`). One line: it wraps badly at 2.
  4. The `[cta]` teases the next post and asks for the follow: `headline: Triceps get cut | **Thursday.**`, a short body,
     `action: Follow`. Keep each headline line short: the Reel's end scene breaks long lines badly ("Bench gets cut", not "Bench press gets cut").
  5. A `[cut]` with 1 item fills its card with REP and the stamp lands on him (renderer). Prefer 2 items per `[cut]` anyway.
- **The Sheet** (2 a week): one complete workout on one screenshot-worthy `[sheet]`, then a short rules `[sheet]`. Ask: save.
- **The Audit** (1 a week, Sunday): REP stamps a whole workout line by line in a `[sheet]` (`- Barbell bench, 5 sets: DELETED`), one
  deadpan `[explainer]` line, then what's left. Use a follower's comment when there is one; otherwise a "classic" made-up
  workout, never passed off as a real person's. Number them (#1, #2 ...). Ask: comment your workout.
- Not in this period: supplement posts, brand intros, general motivation, quizzes, standalone rules posts. Fold a rule into
  the `[sheet]` of a Cut. Finished posts taken off the calendar wait in `parked/`.

Syntax: `[cut]` = `verdict: deleted|kept`, `headline:`, 1-2 `- Name: reason` items, `image:` one per item.
`[sheet]` = `label:`, `headline:`, up to 8 `- Name: value` rows (value DELETED or KEPT draws a stamp). `fit: hero` works on
`[cover]` and `[cta]`.

Text size: nothing the viewer has to read is small. No `[explainer]` / `[tip]` paragraphs in these formats; if a line needs small gray
text, cut the line. `[cut]` reasons 8 words or fewer.

## Older formats (only when the owner asks)
- Real tiers (6+ items that honestly split into tiers) -> tier list: `[cover]`, one `[explainer]` with the
  ranking logic, one `[tiergroup]` per tier worst to best, `[cta]`. Animated Reel = tier Reel.
- Short ranked list (about 3 items or reasons) -> 3-2-1 COUNTDOWN, never tiers: `[cover]`, numbered `[tip]`
  slides from the highest number down (`number: 3`, headline = the name, first bullet = the reason,
  first image), `[cta]`. Animated Reel = countdown Reel.
- Anything else (a rule, a mistake, a myth, a how-to) -> story: `[cover]`, `[explainer]` / `[tip]` /
  `[reference]` slides, `[cta]`. Animated Reel = story Reel.
- Programs and exercise lists -> `[tip]` with `- Exercise: 2 x 6-10` bullets, or `[reference]`.

## Writing each point
- Informative AND polarizing: about 3 punchy lines per point, not one flat sentence. Take a side.
- Ask the owner their take on each point first (rep-voice). Use their words.
- One idea per slide. Headlines 3-7 words with an `**orange**` run on the key words. Body about 25 words max.
- Tier reasons about 8 words; with 3 items per tier shorter still. Don't repeat a word across items on one slide.
- Concrete numbers, pounds not kg, no jargon a newcomer wouldn't get, no hedge words.
- 4-7 slides. Slide 2 stands alone as a second cover.
- End with ONE ask in `[cta]` `action:`: save, comment a keyword (SPLIT for program posts), or follow for the
  next one. Two asks = none. Exception, the Cut standard: the comment question sits on the `[sheet]` and the `[cta]` asks for the follow.

## Images
- Only names that exist in `library/` (matched loosely: see CLAUDE.md "Weekly pipeline"). Check with
  `ls library/` before writing. A missing name makes CI skip the whole post.
- List any image the post needs that isn't in `library/` and ask the owner; never generate REP.

## Self-check before showing copy
Hedge words; anything not true or defensible; jargon; reasons too long for the slide; repeated words;
kg; a cover that breaks rep-cover-rules; images that aren't in `library/`; more than one ask.
Then run a local render (`node scripts/render-week.js <monday>`) and read the warnings: any
"shortened with …" warning means the copy is too long; fix the copy, don't accept the ellipsis.
