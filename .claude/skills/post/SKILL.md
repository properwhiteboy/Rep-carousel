---
name: post
description: Plan, write and film one @repexplains post (one day of a week file, plus its Reel, voice block and caption), after asking the owner its topic, hook and info.
argument-hint: <day MON-SUN> [2] [monday] [topic]
---

# /post $ARGUMENTS

Same as /week, for one post: ask the topic, hook and info first (rep-voice "Ask first"), then full auto. Load the same skills.

1. Parse `$ARGUMENTS`: a day (MON-SUN), optionally `2` for the day's 2nd post, a Monday date and a topic. Resolve the week per
   rep-weekly-workflow. If that post already exists, replace it only when a topic was given; without one, say so and stop.
   **`THU 2` = TikTok only** (rep-weekly-workflow "Two posts a day"): needs a 1st post on that day, a different muscle from it, and
   gets slides and a `## TikTok` caption, nothing else. Skip the Reel, voice and Instagram parts of every step below.
2. No topic given: ask, with 4 options. Avoid topics from the last 4 weeks, and the Reel formats of the days before and after (rep-motion).
3. Pick the takes the way /week step 4 does.
4. Write or replace that day's block in `weeks/<monday>.txt` (keep the file in MON-SUN order, a 2nd post right after the 1st), its block in
   `.reels.md`, `.voice.md` and `.captions.md`, and its line in `.decisions.md`. Its ending teases the next day's 1st post. For a
   1st post, both posts of the day before have to tease it: fix those endings too. Nothing teases a 2nd post. Leave every other post byte-for-byte unchanged.
5. Render locally, fix warnings, run `reel-review <monday> <DAY>` until it scores 90+, send `reel-final.mp4` and the cover slide (a 2nd post: all its slides),
   discard local renders.
6. Commit the week files. End with the post summary, the score and "Happy with it? Type /ship <monday>."
