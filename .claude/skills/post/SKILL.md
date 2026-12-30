---
name: post
description: Plan, write and film one @repexplains post (one day of a week file, plus its Reel, voice block and caption) on full auto.
argument-hint: <day MON-SUN> [monday] [topic]
---

# /post $ARGUMENTS

Same as /week, for one post, on full auto too: no questions unless the arguments say `ask me`. Load the same skills.

1. Parse `$ARGUMENTS`: a day (MON-SUN), optionally a Monday date and a topic. Resolve the week per
   rep-weekly-workflow. If that day already has a post, replace it only when a topic was given; without one, say so and stop.
2. No topic given: pick one. Avoid topics from the last 4 weeks, and the Reel formats of the days before and after (rep-motion).
3. Pick the takes the way /week step 4 does.
4. Write or replace that day's block in `weeks/<monday>.txt` (keep the file in MON-SUN order), its block in
   `.reels.md`, `.voice.md` and `.captions.md`, and its line in `.decisions.md`. Its ending teases the next post, and the post
   before it has to tease this one: fix that ending too. Leave every other post byte-for-byte unchanged.
5. Render locally, fix warnings, run `reel-review <monday> <DAY>` until it scores 90+, send `reel-final.mp4` and the cover slide,
   discard local renders.
6. Commit the week files. End with the post summary, the score and "Happy with it? Type /ship <monday>."
