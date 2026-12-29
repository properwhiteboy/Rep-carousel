# New Reel formats: handoff

Five finished Instagram Reels for the week of 2026-12-28 (WED-SUN) were made by hand from this folder.
They work, but text, lifts and timing are typed into each HTML file. The job is to make them data-driven
and wire them into the weekly pipeline.

## Owner's decisions (Dec 28 2026)
- These formats replace the current animated Reel on Instagram, starting this week. This overrides the format lock to Jan 15.
- TikTok keeps the photo slides (reel-NN.jpg). Don't change them, or the 4:5 slides.
- Voice is OFF by default (owner, Dec 29 2026: he likes words-only better). Make it a per-post switch, `reel-voice: on`,
  so he can test it on one or two posts. The words on screen must explain everything either way, so every deleted lift shows
  its reason long enough to read.
- Under 25 seconds. Show the owner before merging.

## Formats
| File | Format | Fits |
|---|---|---|
| wed.html | swipe: cards swiped DELETED or KEPT, last one is a fake-out, then "2 matches" | deleted-lift posts |
| thu.html | pick-one: 4 options, 3-second countdown, slice 2, "B or C?", reveal | "only 1 stays" posts |
| fri.html | notifications: muscles text you as the set count climbs, REP: "you needed 10.", then the plan | sheets |
| sat.html | phone chat: texts, lifts sliced in half, kept cards, ring, chat again | deleted-lift posts |
| sun.html | pick-two: 6 tiles, countdown, slice 2, then the week that's left | Sunday audit |

All end on the same end card (`endInit` / `endCard` in base.js; sat.html carries its own copy). Its words are the post's
locked ending, word for word.

## Always on (owner, Dec 29 2026)
- Seamless loop: `frame()` in base.js. In the last 0.55 s the end card swipes up while the opening (u < 0) already moves under it,
  so the last frame flows into the first. Check: the change between last and first frame is about the same as between neighbours.
- Frame 0 is already moving and its hook is readable: entrances start before u = 0. No fade-ins.
- A sound hit on every cut (`cut()` in snd.py), at the same time as the picture. The loop whoosh ends on the hit at 0.

## How it works
- Each page has `window.render(u)`: draws the frame at time `u`, no real-time animation.
- `plan.json`: `end` = when the end card starts, `len` = its length, `holds` = `[u, length, extra seconds]`:
  still moments that stretch so people can read. `shoot.js` and `snd.py` use the same map.
- `shoot.js`: Playwright screenshots, 4 per frame blended for motion blur, 1080x1920, 30 fps.
- `snd.py`: makes the sound effects.
- Run: `python3 prep.py && python3 snd.py && bash go.sh wed out.mp4` (needs soundfile, numpy, Pillow, playwright, ffmpeg).
- Safe zone: text and controls inside x 80-960, y 220-1520 (motion and big cards may cross it).

## To build
1. A `reel:` setting per post (swipe, pick-one, pick-two, notifications, chat) plus its data. No setting = the old Reel, unchanged.
2. One data-driven template per format. Lift counts vary, so layouts and timings must too. Compute holds from word count.
3. In CI, write the result as that post's `reel-final.mp4` with a matching `cover.jpg` and manifest fields, so REP Master
   shows it with no app change. Include the new files and data in the post's hash.
4. Voice off = no missing-voice warning. Voice on = CI's Kokoro voice, and holds stretch to fit the longer of the spoken line
   and the reading time. The old Reels keep working.
5. Update the skills (rep-reel-rules, rep-weekly-workflow, rep-slides, week, check), CLAUDE.md, and the format lock.
6. Test: the week of 2026-12-28 must match these five, and older weeks must not re-render or change.

This look (Inter Tight, gradients, dark scenes, slicing) is for these Reels only. Slides keep the brand rules in CLAUDE.md.
