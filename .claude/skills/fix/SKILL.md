---
name: fix
description: Edit one @repexplains post (slides, Reel, voice or caption), re-render it locally and send back only the files that changed.
argument-hint: <day MON-SUN> [2] <what to change>
---

# /fix $ARGUMENTS

Load rep-voice, rep-slides and whichever of rep-motion / rep-reel-rules / rep-caption-rules / rep-cover-rules the change touches.
A change to the Reel (words, format, voice) is a change to the post's `.reels.md` entry; its lifts, reasons and ending come from
the `.txt`.

1. Parse `$ARGUMENTS`: the first word is the day, then `2` (or `2nd`, or `THU2`) for that day's 2nd post, the rest is the change. No `2` =
   the 1st post. Say "THU 2nd post" in your answer on a two-post day. `/fix THU 2 rows ...` where the 2 belongs to the change: the
   words decide, and say which post you changed. Below, `<DAY>` is `THU` or `THU2`. Resolve the week
   (rep-weekly-workflow). Don't ask: if the change can mean two things, do the likelier one and say which in one line.
2. Make a local baseline of that post only, BEFORE editing:
   `REP_FORCE=1 REP_ONLY=<DAY> node scripts/render-week.js <monday>` then
   `rm -rf "$SCRATCH/before" && cp -r output/<monday>/<day>-<slug> "$SCRATCH/before"`
   (`$SCRATCH` = your scratchpad directory). A post with a Reel entry also needs its old Reel there: run step 4's Reel commands first. Never compare against the committed CI renders: CI's Chromium
   anti-aliases text differently, so every file would look changed. Two local renders are pixel-identical.
3. Edit only that post's block (match the day AND the slug) in `weeks/<monday>.txt` / `.reels.md` / `.voice.md` / `.captions.md`. Every other post
   stays byte-for-byte the same.
4. Re-render only that post: `REP_FORCE=1 REP_ONLY=<DAY> node scripts/render-week.js <monday>`, and when the
   change can touch the Reel (slides, voice), `REP_FORCE=1 REP_ONLY=<DAY> REP_FAKE_TTS=1 python3 scripts/animated-reel.py <monday>`
   (about a minute; it also writes cover.jpg and reel-final.mp4). With a `.reels.md` entry, then also
   `REP_ONLY=<DAY> python3 scripts/formats/build.py <monday>` (about 2 minutes, makes the real Reel) and `reel-review <monday> <DAY>`
   until it scores 90+. A 2nd post has no Reel, voice or Instagram caption: only the first command, plus `animated-reel.py` for its
   caption check. Read the warnings for this post and fix them.
5. List what changed: `python3 scripts/changed-files.py "$SCRATCH/before" output/<monday>/<day>-<slug>`
   (images compared by pixels; videos are listed when any slide image or the voice block changed:
   pass `--voice-changed` if you edited voice lines or the `.reels.md` entry).
6. Send ONLY the changed images (and the animated Reel if listed) in one SendUserFile call. For a voice-only
   change say the voiced Reel will come from CI on /ship (sessions use fake TTS). For a caption change, show
   the new caption text in chat instead of files.
7. Discard the local renders (`git checkout -- output && git clean -fdq output`), commit the week files
   with a message saying what changed, and say: "Ship it with /ship <monday>?"
