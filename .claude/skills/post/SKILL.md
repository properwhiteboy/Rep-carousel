---
name: post
description: Plan and write one @repexplains post (one day of a week file, plus its voice lines and caption), asking the owner's takes as tappable questions.
argument-hint: <day MON-SUN> [monday] [topic]
---

# /post $ARGUMENTS

Same as /week, for one post. Load the same skills.

1. Parse `$ARGUMENTS`: a day (MON-SUN), optionally a Monday date and a topic. Resolve the week per
   rep-weekly-workflow. If that day already has a post, ask: replace it, or pick another day.
2. No topic given: offer 3 topics (with format and cover) as one tappable question. Avoid topics from the last
   3 weeks and the formats of the neighbouring days.
3. Ask 2-4 tappable questions about the owner's take on each point.
4. Write or replace that day's block in `weeks/<monday>.txt` (keep the file in MON-SUN order), its block in
   `.voice.md` and in `.captions.md`. Leave every other post byte-for-byte unchanged.
5. Render locally, fix warnings, send the cover slide and the slides that changed, discard local renders.
6. Commit the week files. End with the post summary and "Ship it with /ship <monday>?"
