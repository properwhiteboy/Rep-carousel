---
name: ship
description: Ship a week of @repexplains posts - PR, merge to main, wait for the render CI, then list everything that's ready to post.
argument-hint: <monday>
disable-model-invocation: true
---

# /ship $ARGUMENTS

The owner typing /ship is the approval to open the PR and merge it into `main` (which deploys Pages).

1. Resolve the week (rep-weekly-workflow). Check `weeks/<monday>.txt` exists. Run the local render once and
   stop on any error or missing image; show warnings and ask one tappable question (ship anyway / fix first)
   if there are any. Discard the local renders. Make sure no `output/` file and nothing private is staged
   (rep-voice privacy rules): `git status --short` must only show `weeks/` (plus any repo change the owner asked for).
   Then run `/check <monday>`; if the latest run has any FAIL, CONFLICT or open ASK row, stop and don't merge.
   **Reel gate:** before discarding the renders, run `python3 scripts/formats/build.py <monday>` and
   `python3 scripts/formats/review.py <monday>` (reel-review). It exits with an error when any Reel scores under 90 or is missing. Only 1st posts have a Reel: a
   2nd post (TikTok only) needs its slides and TikTok caption, nothing else.
   Then don't merge, whatever the owner's answer to a warning was: fix it with reel-review first.
2. Commit and push the working branch (`git push -u origin <branch>`, retry network errors up to 4 times).
3. Open a PR into `main` with `gh api repos/properwhiteboy/Rep-carousel/pulls -f title=... -f head=<branch> -f base=main -f body=...`
   (body: every post with day, 1st or 2nd, format and cover sentence, and how it was checked; end with the PR footer
   from the session's attribution instructions). Then merge it:
   `gh api -X PUT repos/properwhiteboy/Rep-carousel/pulls/<n>/merge -f merge_method=squash`.
4. Wait for the "Render weeks" run on `main` for the merge commit: run a background Bash loop that polls
   `gh api "repos/properwhiteboy/Rep-carousel/actions/runs?branch=main&event=push&per_page=5"` every 30 s until the
   run for that head_sha is `completed` (timeout 45 min). Don't sleep in the foreground. If it fails, read
   the failed job's log (`gh api repos/.../actions/jobs/<id>/logs`), fix, and ship again.
5. Then wait for the Pages deploy and fetch
   `https://properwhiteboy.github.io/Rep-carousel/output/<monday>/manifest.json`.
6. Report one line per post: day (1st / 2nd), slug, ready files (reel-final.mp4, cover.jpg, N TikTok JPGs, caption; a 2nd post only
   its TikTok JPGs and caption), the Reel's format, seconds and score,
   and every warning from the manifest (Reel not made, no caption, shortened text, skipped posts and why).
   Link REP Master for the week: `https://properwhiteboy.github.io/Rep-carousel/master/#/week/<monday>`.
   Then run `/check <monday> --after-ship` (the Reels CI made are 25 s or less and score 90+, zero warnings, live site has the new version).
   The week is only shipped when that passes.
7. If the branch's PR is merged, the next work restarts the branch from the latest `main` (see the session's
   git rules).
