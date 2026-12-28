---
name: rep-reel-rules
description: Rules for @repexplains animated Reels and voiceover scripts (weeks/<monday>.voice.md), Reel safe zone, speed-up and the AI label. Use when writing voice lines or checking a Reel.
---

# Reel rules

- Every IG post gets an animated, voiced Reel. CI makes it from the week file (scripts/animated-reel.py):
  tier Reel (2+ `[tiergroup]`), countdown Reel (2+ numbered `[tip]`), otherwise a story Reel.
- Voice: Kokoro "Deep 3" (70% am_puck + 30% am_fenrir, speed 1.15, pitch x0.93). Don't change it unless asked.
- The posted file is `reel-final.mp4`: the voiced Reel (or the animated one if there's no voiceover) sped up
  1.12x. The owner turns on Instagram's AI label for voiced Reels and adds trending audio in the app.
- A post without a `voice.md` entry is a warning. Every post is voiced (owner, Dec 20 2026: both winning Cuts were voiced, so the
  voiced vs silent test ended; post what works). `voice: off` as the only line of a voice.md block still marks a silent post
  (no warning), but only when the owner asks for one.
- Sounds: posts with `[cut]` or `[sheet]` get REP's scan / reject / approve sounds automatically, under the voice.
- Length 18-25 s, and `reel-final.mp4` with the real voice is 25 s max (owner, Dec 26 2026; `/check --after-ship` reads
  `finalSeconds` from CI). Short voice lines keep it there. Sheets (4 slides) may run shorter than 18 s: they're quick on
  purpose (owner, Dec 28 2026); the 25 s cap still applies. Something changes on screen about every second.
- Animated Reels are for Instagram. TikTok gets the photo slides; don't repost the Reel there.

## weeks/<monday>.voice.md
Same `=== DAY | slug ===` headers as the week file, one `key: line` per scene:
- tier Reel: `hook:`, one line per tier letter present (`C:`, `B:`, `A:`, `S:`), `end:`
- countdown: `hook:`, `3:`, `2:`, `1:`, `end:`
- story Reel: `hook:`, `s2:`, `s3:` ... (the slide's number in the post, cover = 1), `end:`
  (the `[cta]` slide is the `end:` scene, so it has no `sN:` line)

Writing the lines:
- Spoken, plain, short: about 3 words per second. A scene holds 1.6 s + 0.2 s per on-screen word (max 5 s)
  and stretches only when its line needs it, so long lines make a slow Reel.
- Write numbers as words ("ninety seconds", "ten reps") so the TTS reads them right.
- Fix a mispronounced word inline with Kokoro's phoneme syntax: `[word](/IPA/)`. Known: "ab"/"Ab" reads as
  "aub", so write `[ab](/ˈæb/)` (plain "abs" is fine). Check a word with misaki's lexicon (`us_gold.json` / `us_silver.json`).
- The hook line says the cover's sentence (plus the sub if it adds tension). The end line says the CTA.
- No hedge words; the same voice as the slides.

## Visual rules (checked by CI and by eye)
- 1080x1920, 30 fps, no audio except the voiceover.
- Everything inside the Reel safe zone: x 80-960, y 220-1520 (nothing in the top 220, bottom 400, right 120).
- In the Reel a one-word sentence gets its own line ("POPULAR.", "DELETED."): that's the style, not a stranded word (owner,
  Dec 28 2026). A lone last word inside one sentence is still a fail.
