---
name: week
description: Plan, write and film a full week of @repexplains posts (weeks/<monday>.txt, .reels.md, .voice.md, .captions.md) after asking the owner each post's topic, hook and info - 14 posts (two a day, the 2nd TikTok only) and 7 finished Reels that score 90+.
argument-hint: <monday, e.g. 2026-12-21>
---

# /week $ARGUMENTS

Load rep-voice, rep-hooks, rep-slides, rep-cover-rules, rep-motion, rep-reel-rules, rep-caption-rules and
rep-weekly-workflow first and follow them.

**Ask first, then full auto (owner, Dec 30 2026).** Ask the topic, the hook and the info of every post (rep-voice "Ask first"), up to 4 posts
per round of questions. Then write, film and check without more questions (rep-voice "Full auto" has the limits).

0. Start from the newest copy: `git fetch`, then look for unmerged branches that touch `weeks/` or `.claude/skills/`
   (`git diff --stat origin/main...<branch>`) and use the owner's newer posts and rules, not the older ones on main.
   When you show Reels, say which week and dates they are for. REP Master opens on the current week.
1. Resolve the week: `$ARGUMENTS` must be a Monday (YYYY-MM-DD); if empty, use the coming Monday. If
   `weeks/<monday>.txt` exists, never replace a post in it: fill only the missing posts. All 14 there (7 before Jan 4, 2027) = say so and stop.
2. Read the last 4 weeks' files, `weeks/<monday>.plan.md` (picks already promised: build exactly those; if a source like the Simple Split is missing, get it from the
   private `repsplit` repo, never swap in something close), `ls library/` (images you may use) and any
   analytics summary the owner pastes or REP Master shows (what worked).
3. Ask the owner (above), then settle two posts for each day MON-SUN (rep-weekly-workflow "Two posts a day"): topic, post type (8 Cuts, 4 Sheets, 2 Audits) and
   cover, plus a Reel format (rep-motion section 1) for the 1st one. Never the same muscle twice in a day. Pick topic, type and Reel format together: the Reel format decides how many lifts go and stay (pick-one keeps exactly 1, pick-two deletes
   exactly 2). Keep the mix, and never the same Reel format two days in a row.
4. Settle each post's takes from the owner's answers: which lifts go, why, and what stays. Search the older weeks for every lift first
   (`grep -in "<lift>" weeks/*.txt`) and keep REP's published verdict. Both endings of a day tease the next day's 1st post (its cover number and
   muscle, or what the Sheet/Audit is). Sunday's teases next Monday's: pick it now and write it in `weeks/<next-monday>.plan.md`.
5. Write `weeks/<monday>.txt` (all 14 posts, a day's 2nd right after its 1st), `weeks/<monday>.reels.md` (a Reel entry for every 1st post), `weeks/<monday>.voice.md`
   (`voice: off` for every 1st post, see rep-reel-rules) and `weeks/<monday>.captions.md` (every post; a 2nd one only `## TikTok`). Write what you picked and
   why in `weeks/<monday>.decisions.md` under "Picked on full auto", one line per post.
6. Render locally (rep-weekly-workflow), fix every warning (shortened text, missing images, parser errors)
   by fixing the copy, re-render until clean. Then run the `reel-review` skill on the week: fix and check again until all 7
   Reels score 90+. Send the owner all 7 `reel-final.mp4` in one SendUserFile call, and the 2nd posts' slides as
   one contact sheet each. Then discard the local renders.
7. Commit the week files on the working branch with a message listing the 14 posts. Don't merge.
8. Run `/check <monday>` (independent subagent). Fix its fails and re-run until every row passes. The week isn't done
   until it does: never say "done" or "ready" before that.
9. End with a table: day (1st / 2nd), cover sentence, Reel format, seconds, reel-review score (2nd posts: "TikTok only"), plus the last /check result and every pick the
   owner may want to change. Last line: "Happy with it? Type /ship <monday>." Never ship on your own.
