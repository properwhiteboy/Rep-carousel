---
name: week
description: Plan and write a full week of @repexplains posts (weeks/<monday>.txt, .voice.md, .captions.md) in one sitting, asking the owner's takes as tappable questions.
argument-hint: <monday, e.g. 2026-12-21>
---

# /week $ARGUMENTS

Load rep-voice, rep-hooks, rep-slides, rep-cover-rules, rep-reel-rules, rep-caption-rules and
rep-weekly-workflow first and follow them.

1. Resolve the week: `$ARGUMENTS` must be a Monday (YYYY-MM-DD); if empty, use the coming Monday. If
   `weeks/<monday>.txt` exists, ask whether to replace it, fill only the missing days, or stop.
2. Read the last 3 weeks' files (topics to avoid repeating), `ls library/` (images you may use) and any
   analytics summary the owner pastes or REP Master shows (what worked).
3. Plan: for each day MON-SUN propose a topic, format (Cut / Sheet / Audit, see rep-slides) and cover (title + accent).
   Ask as tappable questions, up to 4 per call (two calls for 7 days), 3 options per day, the
   recommended one first and labelled "(Recommended)". Keep the format mix rule.
4. Per post, in day order: ask 2-4 tappable questions about the owner's take on each point (the main claim,
   what goes on each point or tier, the surprise, and the one "why" from the owner; the ending is locked, see rep-voice).
   Options should be real, specific positions, including one spicier option. One AskUserQuestion call per post.
   Each ending teases the next post (its cover number and muscle, or what the Sheet/Audit is); Sunday's teases next Monday's.
5. Write `weeks/<monday>.txt` (all 7 posts), `weeks/<monday>.voice.md` (a voice entry for every post) and
   `weeks/<monday>.captions.md` (every post) using the owner's answers.
6. Render locally (rep-weekly-workflow), fix every warning (shortened text, missing images, parser errors)
   by fixing the copy, re-render until clean. Send the owner every post's `slide-01.png` (cover) in one
   SendUserFile call, plus any slide you had doubts about. Then discard the local renders.
7. Commit the three week files on the working branch with a message listing the 7 posts. Don't merge.
8. Run `/check <monday>` (independent subagent). Fix its fails and re-run until every row passes. The week isn't done
   until it does: never say "done" or "ready" before that.
9. End with a table: day, slug, format, cover sentence, voice yes/no, caption yes/no, images flagged, plus the last /check
   result. Then ask one question: "Ship it now with /ship <monday>?"
