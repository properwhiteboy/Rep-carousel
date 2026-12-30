---
name: rep-cover-rules
description: Rules for the [cover] slide and the Reel cover image (cover.jpg) of @repexplains posts. Use when writing a cover or checking a cover render.
---

# Cover rules

## The [cover] slide
- `title:` + `accent:`. The orange accent finishes the title's sentence (`title: Your 90-second rest is` / `accent: too short`)
  or is a second short sentence (`title: Your 24-set shoulder day?` / `accent: Overhead press is out.`; owner, Dec 27 2026).
- The hook rules apply (rep-hooks): about the viewer, no hedge words, no "ranked", about 8 words total
  (up to 12 with the accent for the proven "too many" hook; owner, Dec 30 2026).
- Always `fit: hero` (since Dec 17, 2026): REP fills at least half the slide with the orange glow, the title sits above him, and
  the Reel shows all of it moving from the first frame. Keep title + accent to 3 lines in total.
- Pick a polarizing image: REP doing something to the lift the cover deletes (tosses the barbell, drops the rope in the trash,
  tapes off the bench, kicks the dumbbell away), with a smug or unimpressed face (owner, Dec 27 2026: "more polarizing on the
  cover like last week"). A new pose per post; never reuse a cover image within 4 weeks. No unused one left in
  `library/`: use an unused pose where REP looks bored, smug or unimpressed, never one doing the deleted lift, and list the missing pose
  for the owner. Audits keep REP's stamp pose
  (`rep-audit-barbell`; owner, Dec 27 2026).
- `sub:` is a small tease in parentheses that adds a reason to keep swiping: `(set two is the proof)`,
  `(planks aren't even close)`. Never the hook itself.
- `image:` one REP or exercise image that matches the hook.
- Headline wrapping is balanced (no lone short word on a line). If a render still strands a word, fix the
  copy or use a typed non-breaking space, not ` | `, unless the owner wants a specific break.

## The Reel cover (cover.jpg, made by CI)
- Old Reels: made from the end of the hook scene, 1080x1920. New Reels (rep-motion): a designed thumbnail
  (`scripts/formats/cover.js`), never a frame of the video (owner, Dec 30 2026).
- It is made from the `[cover]` slide: "Your chest day has" small, "4 lifts / too many" as big as the frame allows (any other cover:
  title small, accent huge), over the format's own look: swipe = the card and the X, pick-one = the options with one sliced,
  pick-two = one sliced and a "?", notifications = the first two messages, chat = the first text and REP's answer.
  REP's cover pose pops out in front (the tiles carry pick-one and pick-two). Nothing to write per post.
- It has to read at phone-grid size: shrink it to 130 px wide and look. Words cropped, REP's face covered or a card covering words = fix.
- Instagram's profile grid shows the center 3:4 (y 240-1680). Title, accent and image must sit inside that
  crop, centered. Check by cropping and looking at it, not by trusting the maths.
- Saved with Pillow, quality 95, subsampling 0 (like the TikTok JPGs).
