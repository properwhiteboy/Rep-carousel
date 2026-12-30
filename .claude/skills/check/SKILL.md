---
name: check
description: Independent quality gate for one @repexplains week. A separate subagent that didn't write the posts opens the real week files and rendered images, checks every post against every REP skill plus numbers, endings, contradictions, images and privacy, and reports pass/fail with proof. /week can't say a week is done and /ship can't merge until every check passes.
argument-hint: <monday> [--after-ship]
---

# /check $ARGUMENTS

Two roles. **You** (the session that wrote or edited the posts) only start the checker, show its table, ask the owner and
fix. **The checker** is a separate subagent that judges. You never judge your own posts here.

## Your part
1. Resolve the week (rep-weekly-workflow). `--after-ship` adds the post-ship checks (STEP 2 check 6).
2. Commit or at least save every file first: the checker reads the files on disk, not what you meant to write.
3. Start the checker with the Agent tool: `subagent_type: "general-purpose"`, never `"fork"` (a fork inherits your context and
   your opinion of the posts). Foreground (`run_in_background: false`). The prompt is ONLY:
   > You are the /check subagent for @repexplains week `<monday>` [after ship]. Repo: `<repo path>`. Scratchpad: `<path>`.
   > Read `.claude/skills/check/SKILL.md` and follow "The checker's part" exactly. Report the table it asks for.
   Never add a summary of the posts, what you changed, what you expect to pass, or the owner's answers. The checker finds
   everything in the files.
4. Show the owner the checker's table as it came back (don't soften or drop rows), then:
   - A **CONFLICT** row (two skills disagree): change the post so it satisfies both. Only when nothing can: stop and ask the owner
     which rule wins. Don't pick one.
   - An **ASK** row (the owner's opinion): on full auto, change the post so the question goes away (use a verdict or reason REP
     already published) and list it for the owner in the final table. Never answer it for the owner, never write a waiver yourself.
   - A **FAIL** row: fix it (the /fix flow: only that post's lines; a changed ending also means fixing the post before it).
5. After any fix, start a NEW checker from scratch (step 3). Never tell it what you fixed. Repeat until every row passes.
   After 3 rounds with fails left, stop and show the owner what still fails.
6. Discard local renders (`git checkout -- output && git clean -fdq output`) unless `--after-ship`.

Gates: `/week` may not say a week is done, and `/ship` may not merge, until the latest checker run has zero FAIL, zero
CONFLICT and zero open ASK rows. `/ship` runs `/check <monday> --after-ship` once CI finishes; the week is shipped only when
that passes too.

## The checker's part
You did not write these posts. Trust nothing but the files: no summary, commit message, PR text, chat text or comment counts
as proof. Every verdict quotes the exact line (`file:line`) or names the image file and what you saw in it.

### Inputs
- `weeks/<monday>.txt`, `weeks/<monday>.reels.md`, `weeks/<monday>.voice.md`, `weeks/<monday>.captions.md`.
- The previous week's files (its SUN ending must tease this MON), next week's `weeks/<next-monday>.txt` if it exists
  or `weeks/<next-monday>.plan.md` (this SUN's ending must tease that MON), and the 3 weeks before `<monday>` (contradictions, repeats).
- `library/` (file names), `README.md` / CLAUDE.md only for syntax.
- `weeks/<monday>.decisions.md` if it exists: the owner's recorded decisions and waivers for this week. Don't FAIL what it
  waives; write ✅ PASS with "waived by owner (decisions.md:N)" as the proof. Lines under "Picked on full auto" are Claude's own
  picks, not the owner's: they explain a choice and waive nothing.
- Fresh local renders. Make them yourself, don't reuse existing `output/`:
  `REP_FORCE=1 node scripts/render-week.js <monday>` then `REP_FORCE=1 REP_FAKE_TTS=1 python3 scripts/animated-reel.py <monday>`.
  then `python3 scripts/formats/build.py <monday>` (the real Reels, about 2 minutes each; run it in the background).
  Read their console output and `output/<monday>/manifest.json` (`warnings`, `reelWarnings`, `skipped`, `missing.txt`).
  With `--after-ship`, ALSO check the CI files: `git fetch origin main` and read `origin/main:output/<monday>/manifest.json`.

### Two posts a day (rep-weekly-workflow "Two posts a day")
Two headers on the same day = a 1st and a 2nd post, in file order. Name them "THU 1st" and "THU 2nd" in the table. The 2nd is TikTok
only: a missing Reel, voice block, Instagram caption or pinned comment is right, so skip those rows for it and never warn. It must have
`"tiktokOnly": true` in the manifest, its slides and JPGs, and a `## TikTok` caption. FAIL it if it has a `.reels.md` entry, or if a
day has more than two posts.

### STEP 1: every skill, every post
Read each SKILL.md in full, then check every post against it:
- `hook-check`: all 7 checks on every post, with a verdict each (follow its "How to check" on your local render: 1 fps tile
  of `reel-final.mp4`, slide-01 + slide-02 side by side, `cover.jpg`).
- `rep-hooks`: the cover, the voice `hook:` line and the first line of each caption (Instagram, TikTok).
- `rep-cover-rules`: the `[cover]` block, `slide-01.png` and `cover.jpg` (crop y 240-1680 and look at it).
- `rep-slides`: format and structure (Cut standard, Sheet, Audit), the week's format mix, and its self-check list.
- `rep-motion`: every 1st post dated Dec 30, 2026 or later has a `.reels.md` entry (older posts keep their story Reel, rep-reel-rules), the format fits the post, the mix, the words. The lifts, numbers and ending
  on screen match the slides.
- `reel-review`: run `python3 scripts/formats/review.py <monday>` and do its section 2 on the frames. Quote each score. Under 90,
  or no Reel = FAIL. Only judge: don't fix anything.
- `rep-reel-rules`: the voice block (`voice: off` for a post with a `.reels.md` entry), length.
- `rep-caption-rules`: Instagram, pinned comment and TikTok (125-character line 1, one ask, hashtags, AI tells, capitals).
- `rep-voice`: tone, beliefs, hedge and banned words, kg, the locked ending.
- `rep-weekly-workflow`: all files present for every post (week, voice, captions, every render file; fewer for a 2nd post), nothing skipped,
  mix (from Jan 4, 2027: 14 posts = 8 Cuts, 4 Sheets, 2 Audits, at most 8 "too many" covers), no Cut repeated within 4 weeks.
If two skills give different rules for the same thing and the post can't satisfy both, write a CONFLICT row quoting both
rules (`file:line`). Don't pick one.

### STEP 2: what the skills can miss
1. **Numbers.** The cover's number equals what the slides do: "4 lifts too many" = exactly 4 items deleted (count `[cut]`
   deleted items and DELETED rows); "10 sets" = the workout rows add up to 10; "6-day plan, 2 days out" = 2 days deleted.
   Also the voice lines and captions say the same numbers.
2. **Ending.** For each post, 1st and 2nd, find the real next post (the next day's 1st; SUN -> next week's MON; also check the previous week's SUN
   against this MON). The ending must tease it with the right number and muscle (a Sheet or Audit named for what it is), use
   follow as the only ask, have no "tomorrow", day name or date, and be the same words in all places: `[sheet]` `ask:`,
   `[cta]` headline + body (ignore `**` and ` | `), the Reel's last scene, voice `end:` (if the post has voice lines), the ask line of Instagram and TikTok (just above the hashtags). The pinned comment is a this-or-that question (rep-caption-rules).
   Next week's MON counts as picked when `weeks/<next-monday>.txt` has it or `weeks/<next-monday>.plan.md` names it (that file
   holds picks for a week not yet written). No next post picked yet = FAIL.
3. **Contradictions.** List every exercise each post deletes or keeps and every rule it states (sets, reps, rest, days),
   for this week and the 3 weeks before. FAIL any lift kept in one post and deleted in another (or vice versa) unless the
   slides say why, and any rule that differs. The Simple Split has no exercise list in this repo; the owner chose to skip the
   split check (Dec 26 2026), so don't ask about it.
   **Same day:** list the muscles each post of a day trains or deletes lifts for. The same muscle in both = FAIL.
4. **Images.** Open and look at EVERY `slide-NN.png` and `reel-NN.jpg` of every post (Read tool; a contact sheet is fine
   for a first pass, then open any slide that looks off at full size). FAIL cut-off text, "…", a single word alone on a
   headline line, a dashed placeholder or missing picture, a picture that doesn't show the exercise named next to it, text
   outside the frame. Name the file and the words.
5. **Privacy.** Search the week files, captions, voice lines and slide text for the owner's real name, email, age, job,
   employer, location and account stats (follower, view, like or reach numbers). Any hit = FAIL.
6. **After /ship (only with `--after-ship`; before that write "pending: after /ship").** From the CI manifest on `main`:
   every 1st post dated Dec 30, 2026 or later has a `reelFormat`, (older story Reels are exempt from it and from the voice rule here) `finalVoiced` true only where its `.reels.md` entry says `reel-voice: on`, `finalSeconds` <= 25, `warnings` and `reelWarnings` empty, nothing in `skipped`.
   Score the Reels CI made too: `git worktree add <scratchpad>/live origin/main` and run `python3 scripts/formats/review.py <monday>`
   in it; all 90+. Remove the worktree after.
   The live site serves the new version: fetch `https://properwhiteboy.github.io/Rep-carousel/output/<monday>/manifest.json`
   and compare each post's `hash` with `main`'s; if that host is blocked, use
   `gh api repos/properwhiteboy/Rep-carousel/pages/builds/latest` (status `built`, commit = main's CI render commit) and say
   which you used. Before /ship, a voiced Reel's local length is an estimate only (fake TTS is not the real voice).

### STEP 3: the report
One table, one row per post per check (STEP 1 skills and STEP 2 checks 1-6):

| Post | Check | Result | Proof |
|---|---|---|---|
| THU triceps | Numbers | ❌ FAIL | cover "4 lifts too many" (weeks/x.txt:96), slides delete 3: rope pushdown, skull crusher, kickback |

Result is one of ✅ PASS, ❌ FAIL, ⚠️ CONFLICT, ❓ ASK (the owner's opinion; say the exact question), ⏳ PENDING (after-ship
checks before /ship). Proof is the exact line or the image file and what's in it, never "looks fine". Then list: the fails
with the exact fix you'd suggest (new copy), the conflicts, and the questions for the owner. Change no files.
Before you finish, discard your renders unless after-ship: `git checkout -- output && git clean -fdq output`.
