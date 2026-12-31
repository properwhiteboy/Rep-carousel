---
name: rep-motion
description: How @repexplains Reels move, look and sound - which of the 5 formats fits which post, the seamless loop, frame 1, sound hits, reading time, colors, type and the words each format needs. Load it any time a Reel is written, picked, changed or fixed (weeks/<monday>.reels.md or scripts/formats/).
---

# Reel motion rules

These Reels are made by `scripts/formats/` from two files. Lifts, reasons, pictures, set counts and the ending come from
`weeks/<monday>.txt`. The format and the words only the Reel has come from `weeks/<monday>.reels.md`. Nothing is typed into a
template. The exact lines each format takes are at the top of `scripts/formats/build.py`; read them before writing an entry.

## 1. Pick the format
Look at what the post does, not at what's easy.

| The post | Format | Limits |
|---|---|---|
| Deletes lifts, 1 to 4 stay | `swipe` or `chat` | 3 to 8 lifts |
| Only 1 stays, or "which one is best" | `pick-one` | 3 to 8 options |
| Exactly 2 go (Sunday audit) | `pick-two` | 4 to 8 lifts or days |
| A whole workout on one sheet | `notifications` | 3 to 8 lifts, 6 to 12 messages |

- Only a day's 1st post gets a Reel. Never write an entry for a 2nd post (TikTok only).
- Never the same format two days in a row, and at most 2 of each in a week.
- A post that only partly fits: use `options:` to show just the lifts the format needs (THU back, 2026-12-28).
- `chat` also needs a `[sheet]` with sets, because the ring counts them.
- 7 or 8 lifts run close to 25 s. Pick `swipe` or `pick-one` and keep every reason under 7 words.

## 2. Every Reel
1. **Seamless loop.** The end card swipes up while the opening already moves underneath. The last frame flows into the first.
2. **Frame 1 is moving and its hook can be read.** No fade-in, no empty screen, nothing covering the hook.
3. **A sound on every cut**, on the same frame as the picture. Slices and scene changes get the hard hit.
4. **A reason on screen for every deleted lift.** At least 1 second, and 0.3 s + 0.14 s per word if that's longer.
5. **Under 25 seconds.** 16 to 23 is the sweet spot.
6. **Safe zone:** words stay inside x 80-960 and y 220-1520. No word is held half off the screen.
7. **The ending is the post's `[cta]`, word for word.** Never retype it in reels.md.
8. Something changes about every second. A still moment is only there so people can read.
9. The word "Cut" is never on screen or in the caption. Lifts are DELETED or KEPT.

## 3. Words
- The Reel is about its post: the hook names the same thing as the cover (same muscle, day or plan, same number), and lifts, reasons,
  sets and the ending are the post's. When a post changes, change its `.reels.md` entry in the same commit and film it again.
- Hook: 8 words or fewer (the owner's own run 4 to 8), a number or REP doing something. REP's name is fine here, never on a cover. "4 rows. **1** stays." "REP is swiping | on your workout".
- Reasons: 7 words or fewer, 5th-grade words, about the body or the weight. "Your lower back quits first."
  Shorter than the slide's reason? Add `- Lift: reason` to the entry. The meaning stays the same.
- ` | ` breaks a line where the sentence breathes. `**orange**` marks 1 thing per screen.
- Notifications: muscles talk like tired friends in lower case, funnier each time. REP answers in 4 words or fewer.
- Chat: you complain, REP answers in 3 words or fewer. "chest day took 2 hours" / "delete 4".
- Every number on screen matches the post. build.py stops the Reel when it doesn't.

## 4. Look
- Orange scene `#F58A2E` to `#D45F0E` = start, or good news. Dark scene `#191715` with an orange glow = deleting.
  Cream end card = the ask. The scene color changes when the mood does.
- Orange text `#FFAE5E` to `#E8781E` for the one word that matters. Cream `#FFF6EA` on dark, near-black `#2B2927` on white.
- Type: Inter Tight, 800 for hooks and names, 700 for reasons. Reasons are 46 px or bigger.
- White cards with big round corners, soft shadow, REP pictures from `library/` only.
- A deleted lift turns gray, splits in two and gets the DELETED stamp. A kept one stays in color.
- This look is only for Reels. Slides and TikTok keep the brand rules in CLAUDE.md.

## 5. Movement and sound
- Things arrive fast and settle softly with a small overshoot. They leave faster than they came.
- Cards tilt a few degrees. The camera shakes only on a slice.
- Sounds: hit (cut, slice), whoosh (card leaves), pop (card lands), ding (kept, done), tick (countdown), buzz (message).
  All are made in `scripts/formats/sound.py`. No music: the owner adds a trending sound in the app.

## 6. Voice
- Off by default (owner, Dec 29 2026). The words on screen have to explain everything alone.
- One line in the post's entry turns it on: `reel-voice: on`. It's REP's voice (Deep 3) at the pace of the old Reels.
- Scenes stretch until he's done. Lines never overlap and are never sped up. In a long Reel he skips the lift's name.
- In `chat` and `notifications` he only says his own words.
- Voice adds 1 to 3 s. Over 25 s: shorten reasons or turn it off. An 8-lift `swipe` doesn't fit with voice.
- Voiced Reels need Instagram's AI label. REP Master says so.

## 7. Changing a template
- Change `scripts/formats/<format>.js`, never `app.js`, `index.html` or `fonts/`: those re-render every older week.
  `scripts/render-week.js` and `scripts/animated-reel.py` don't (`CODE_PINS`, CLAUDE.md).
- A template change re-renders every post that uses it. Look at `scripts/formats/tests/` with 4, 6 and 8 lifts first:
  `REP_STILLS=0,3,6,cover python3 scripts/formats/build.py --try <week.txt> <reels.md> <DAY> <folder>` writes stills in seconds.
- Then run `reel-review`. A Reel isn't done until it scores 90+.
