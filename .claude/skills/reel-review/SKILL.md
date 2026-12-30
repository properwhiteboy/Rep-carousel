---
name: reel-review
description: Scores a finished @repexplains Reel out of 100 by checking the video itself - loop seam, frame 1, reading time, sound hits, length, safe zone, spelling and the post's locked ending - then fixes it and checks again until it scores 90+. Use after any new-format Reel is made or changed, and before /ship.
argument-hint: <monday> [WED THU ...]
---

# reel-review $ARGUMENTS

Only a day's 1st post has a Reel. A 2nd post is TikTok only: `review.py` skips it, and that's no fail.
Judge the video, never the code. A Reel under 90 is not finished, and `/ship` can't merge it.

## 1. Measure
```bash
pip install -q rapidocr-onnxruntime pyspellchecker
python3 scripts/formats/build.py <monday>          # only makes Reels that changed, about 2 minutes each
python3 scripts/formats/review.py <monday> [DAYS]  # about 30 seconds each
```
It pulls real frames and the real sound out of `output/<monday>/<post>/reel-final.mp4`:

| Check | Points | How it's measured |
|---|---|---|
| Loop | 15 | change from the last frame to the first, next to the changes around it |
| Frame 1 | 15 | is it moving, and can the hook be read in the picture |
| Reading time | 25 | how long each line can really be read, 6 looks a second. Every deleted lift needs its reason |
| Sound | 15 | time between each cut and the nearest hit, scene changes without sound, voice lines missing or overlapping |
| Length | 10 | 25 s or less, 1080x1920, 30 fps |
| Safe zone | 10 | where the words sit, words sliced by the edge, and names covered by the countdown |
| Ending | 10 | word for word the post's `[cta]`, spelling, no "Cut" |

Any line marked MUST FIX caps the score at 85, so it fails no matter how good the rest is.

## 2. Look
The numbers can't see ugly. Open these frames with the Read tool:
`ffmpeg -i <reel-final.mp4> -vf "fps=1,scale=270:-1,tile=8x4" -frames:v 1 <scratchpad>/<day>.jpg` and `cover.jpg`.
Take off points for anything the owner would send back, and say at what second:
- 15: a picture that isn't the lift named next to it (look at the machine, not the file name), a card covering words, an empty or broken scene
- 10: words that touch or crowd each other, a joke or line that makes no sense without the slides
- 5: one word alone on a line, a scene that feels empty, a weak cover in the 3:4 grid crop (y 240-1680)

## 3. Fix and check again
Fix the cause, rebuild that day (`REP_ONLY=WED python3 scripts/formats/build.py <monday>`) and go back to step 1.
- Words too long, too short on screen, or the Reel is over 25 s: shorten the reason in `reels.md`.
- Ending or number wrong: fix the week file, never the Reel.
- Loop, frame 1, sound or safe zone: it's the template. Follow rep-motion section 7, then review every post that uses it.
Never change `review.py` to make a Reel pass. Still under 90 after 3 rounds: stop and show the owner what's wrong.

## 4. Report
One line per Reel: score, format, seconds. Under it each problem with its time in the video and what you did about it.
Then discard the local renders: `git checkout -- output && git clean -fdq output`.
