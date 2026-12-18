---
name: hook-check
description: Check one @repexplains post's hook and Reel against the owner's 5 standards (direct language, third-grade words, names/numbers/emotion, best line in the first 10 seconds, payoff not given away too early) and report a verdict per check. Use when the owner asks if a hook or video "meets the standards" or to check a hook before shipping.
argument-hint: <day MON-SUN> [monday]
---

# /hook-check $ARGUMENTS

Load rep-voice, rep-hooks and rep-cover-rules first. This is a check: change nothing unless the owner picks a fix.

## The owner's 5 standards (Dec 18, 2026, their words)
1. The hook has specific, clear, direct language.
2. The video is understandable with third-grade vocabulary.
3. The hook uses names, numbers or emotional language the ideal audience relates to.
4. The most interesting line or detail is not hidden outside the first ten seconds.
5. The video doesn't give away the payoff too early.

"Make no mistakes": judge what the viewer actually sees and hears, not what the week file intends.

## How to check
1. Resolve the week and day (rep-weekly-workflow). Read the post's block in `weeks/<monday>.txt`, its voice block
   and its caption.
2. Render that post locally: `REP_FORCE=1 REP_ONLY=<DAY> node scripts/render-week.js <monday>` then
   `REP_FORCE=1 REP_ONLY=<DAY> REP_FAKE_TTS=1 python3 scripts/animated-reel.py <monday>`.
3. Build a timeline from the posted file: one frame per second of `reel-final.mp4`
   (`ffmpeg -i reel-final.mp4 -vf "fps=1,scale=240:-1,tile=8x4" -frames:v 1 <scratchpad>/tile.png`) and look at it.
   Write down which scene is on screen at each second. Also look at `slide-01.png` and `cover.jpg`.
   For a voiced post, the voice lines are part of the video: check their words too.
4. Judge each standard:
   - **Direct:** the big text says exactly what's wrong or what they get, with no hedge words or vague words
     ("things", "stuff", "some exercises").
   - **Third grade:** flag each word on screen or in the voice a kid wouldn't know ("limit", "stable", "slack",
     "optimal"). Common gym words the audience knows (quads, glutes, hamstrings, sets, reps) are fine; say so.
   - **Names, numbers, emotion:** a number, a named exercise or muscle, "your", or a feeling (mad, wrong, wasted).
     It must be in the BIG text: the small sub doesn't count (rep-hooks).
   - **First 10 seconds:** name the post's most interesting line or detail (usually the most painful deletion
     or the hottest take) and the second it first appears. It fails if it appears after 10 s.
   - **Payoff too early:** name the open question that keeps people watching and when it's answered. It fails
     if every surprise is out early and the rest only repeats or lists (e.g. all deletions shown by 8 s of 27 s,
     then only kept lists). Spoiling the answer on the cover or in the sub counts as giving it away.
5. Discard the local renders (`git checkout -- output && git clean -fdq output`).

## Report
Start with the overall verdict, then the second-by-second timeline in one line, then a table: check,
verdict (✅ Pass / ⚠️ Partly / ❌ Fails), why (quote the exact words and seconds). End with numbered fixes
written as the exact new copy, each tied to the check it fixes, and ask which to make. When the owner picks
fixes, apply them with the /fix flow and re-run this check on the result. When two standards pull against
each other (putting the hot take in the big text spoils some of the payoff), say so and name the trade-off.
