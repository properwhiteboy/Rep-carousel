---
name: rep-slides
description: Slide-writing rules for @repexplains posts in weeks/<monday>.txt (structure, slide types, which format to pick, self-check). Use when writing or editing any REP slide.
---

# Slide rules

Syntax: CLAUDE.md "Slide types and syntax" and README "Slide syntax". Week files use
`=== MON | kebab-slug ===` headers and `image: <library-name>` lines.

## Pick the format (Dec 17, 2026 to Jan 15, 2027: only these three)
These are the slides. The Reel has its own format on top (owner, Dec 30 2026): pick it at the same time with rep-motion, because it
sets how many lifts go and stay.
- **The Cut** (8 a week from Jan 4, 2027; the owner calls it a deletion): one muscle (or one whole plan, e.g. "Your January plan has 4 lifts too many"; owner, Dec 28 2026), the usual exercises, REP deletes most of them. `[cover]` hero, 1-2 `[cut]` deleted, 1-2 `[cut]`
  kept, one `[sheet]` with how to run it, `[cta]` hero. The number on the cover must equal the exercises deleted.
  Cut standard (owner, Dec 20 2026):
  1. Max 6 slides.
  2. Slide 2 is a `[cut]` deleted with 2 exercises, one of them the lift named on the cover (the most painful deletion).
  3. The `[sheet]` carries the post's ask under the workout as `ask:` (see "10/10 call to action" below; replaces the
     Dec 20 comment question).
  4. The `[cta]` is the same ask, teasing the next post: `headline: Next: I delete 4 of your **triceps lifts.**`,
     `body: Follow before your next arm day.`, `action: Follow`.
  5. A Cut that keeps only 1 lift gets a `pick-one` Reel. (Reel limits never apply to a day's 2nd post: it's TikTok only.)
  6. A `[cut]` with 1 item fills its card with REP and the stamp lands on him (renderer). Prefer 2 items per `[cut]` anyway.
- **The Sheet** (4 a week): `[cover]`, a short rules `[sheet]` (slide 2: the why behind the cover's number, with one stamped row),
  then the complete workout on one `[sheet]` second-to-last, then `[cta]` (owner, Dec 27 2026: the workout comes last so people
  keep scrolling). Ask: follow (10/10 call to action).
- **The Audit** (2 a week, one on Sunday): REP stamps a whole workout line by line in a `[sheet]` (`- Barbell bench, 5 sets: DELETED`), one
  deadpan `[explainer]` line, then what's left. Exactly 2 lines are DELETED, so it fits a `pick-two` Reel. Use a follower's comment when there is one; otherwise a "classic" made-up
  workout, never passed off as a real person's. Number them (#1, #2 ...). Ask: follow (10/10 call to action).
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
- Take REP's side from what he already published (rep-voice "Full auto"). Ask the owner the topic, hook and info first (rep-voice "Ask first").
- One idea per slide. Headlines 3-7 words with an `**orange**` run on the key words. Body about 25 words max.
- Tier reasons about 8 words; with 3 items per tier shorter still. Don't repeat a word across items on one slide.
- Concrete numbers, pounds not kg, no jargon a newcomer wouldn't get, no hedge words.
- 4-7 slides. Slide 2 stands alone as a second cover.
- End with ONE ask, written to the 10/10 call to action below. Two asks = none.

## 10/10 call to action (owner, Dec 21 2026)
Every ask has all 5:
1. **One action.** Never "follow, comment and save" together. No second ask anywhere in the post (no "Screenshot this"
   label, no comment question on a Follow post).
2. **A payoff:** exactly what they get next. "Next: I delete 4 of your triceps lifts", not "more tips".
3. **A when:** their next workout ("before your next arm day"), never a date or "tomorrow".
4. **A sting:** missing it feels like losing out. They train it wrong again if they don't follow.
5. **Easy:** one tap.

Where it goes, word for word in all three places:
- The `[cta]` (last slide): first sentence as `headline:` (payoff run in `**orange**`), second as `body:`, and a one-word
  `action: Follow` pill.
- The `[sheet]` with the workout, as `ask:` (both sentences), because most viewers never reach the end. A post with two
  sheets puts it under the workout (Sheet: the workout sheet, second-to-last; Audit: "What's left"). Up to 3 lines; rows shrink to fit.
- The caption's ask line, just above the hashtags (rep-caption-rules).
- The voiceover says it once, as `end:`. The `[sheet]` voice line doesn't repeat it (twice in a row costs watch time).

Locked for every format (rep-voice "Locked ending"): tease the real next post. Cut next: "Next: I delete [N] of your [muscle]
lifts. Follow before your next [muscle] day." Sheet or Audit next: say what it is ("Next: your whole pull day on one slide.
Follow before your next pull day."). [N] and the muscle match the next post's cover. Pick the next post before writing it.

Check every post against all 5 before shipping and list any that fail.

## Images
- Only names that exist in `library/` (matched loosely: see CLAUDE.md "Weekly pipeline"). Check with
  `ls library/` before writing. A missing name makes CI skip the whole post.
- Never generate REP. A post that needs an image that isn't in `library/`: pick another lift, and list the image for the owner.

## Self-check before showing copy
Hedge words; anything not true or defensible; jargon; reasons too long for the slide; repeated words;
kg; a cover that breaks rep-cover-rules; images that aren't in `library/`; more than one ask; an ask missing any of the 5
(10/10 call to action) or not word for word on the `[sheet]`, the `[cta]` and the caption's ask line; an ending whose number or
muscle doesn't match the next post's cover.
Then run a local render (`node scripts/render-week.js <monday>`) and read the warnings: any
"shortened with …" warning means the copy is too long; fix the copy, don't accept the ellipsis.
