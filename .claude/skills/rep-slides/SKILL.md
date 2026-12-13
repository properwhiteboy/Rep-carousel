---
name: rep-slides
description: Slide-writing rules for @repexplains posts in weeks/<monday>.txt (structure, slide types, which format to pick, self-check). Use when writing or editing any REP slide.
---

# Slide rules

Syntax: CLAUDE.md "Slide types and syntax" and README "Slide syntax". Week files use
`=== MON | kebab-slug ===` headers and `image: <library-name>` lines.

## Pick the format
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
- 6-9 slides. Slide 2 stands alone as a second cover.
- End with ONE ask in `[cta]` `action:`: save, comment a keyword (SPLIT for program posts), or follow for the
  next one. Two asks = none.

## Images
- Only names that exist in `library/` (matched loosely: see CLAUDE.md "Weekly pipeline"). Check with
  `ls library/` before writing. A missing name makes CI skip the whole post.
- List any image the post needs that isn't in `library/` and ask the owner; never generate REP.
- `seated-leg-curl` is really a leg extension: flag it (rep-voice).

## Self-check before showing copy
Hedge words; anything not true or defensible; jargon; reasons too long for the slide; repeated words;
kg; a cover that breaks rep-cover-rules; images that aren't in `library/`; more than one ask.
Then run a local render (`node scripts/render-week.js <monday>`) and read the warnings: any
"shortened with …" warning means the copy is too long; fix the copy, don't accept the ellipsis.
