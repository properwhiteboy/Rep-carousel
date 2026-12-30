---
name: rep-caption-rules
description: Caption rules for @repexplains (IG caption, pinned comment, TikTok caption) and the weeks/<monday>.captions.md format. Use when writing or checking any REP caption.
---

# Caption rules

- In the owner's voice: casual, short sentences, normal capital letters (capitalize every sentence and line;
  never all lowercase), contractions, "you". An occasional 😭 💀 👀 as punctuation, never decoration.
- Hook within the first 125 characters (what shows before "... more"). Never a greeting, hashtag or emoji first.
  For a Reel the video already hooked them: line 1 adds context or a twist, not the cover repeated word for word.
- Body: 2-4 short paragraphs, blank lines between. Put search phrases ("leg day", "progressive overload",
  "rest between sets") in normal sentences.
- ONE ask, word for word the post's ask (10/10 call to action below), as the last line of text: only the hashtag line
  comes after it (owner, Dec 28 2026).
  No other ask anywhere in the caption ("Save this", "Defend X in the comments", "Swipe for the rules" all go).
- Up to 5 specific hashtags on their own line just AFTER the ask, as the very last line (owner, Dec 28 2026).
  Never #fyp #viral #explorepage. No links.
- No AI tells: no em dashes, no "it's not just X, it's Y", no "let's dive in", no rule-of-three rhythm,
  no stock words (crucial, unlock, elevate, game-changer). Pounds, never kg. No hedge words.
- Anonymity: nothing that identifies the owner (rep-voice).

## 10/10 call to action (owner, Dec 21 2026)
Every ask has all 5: (1) one action only, never "follow, comment and save" together; (2) a payoff, exactly what they
get next ("Next: I delete 4 of your triceps lifts", not "more tips"); (3) a when, their next workout, never a date; (4) a sting,
missing it feels like losing out; (5) easy, one tap.
Locked for every format (rep-voice "Locked ending"): follow, teasing the real next post with its number and muscle.
"Next: I delete 4 of your triceps lifts. Follow before your next arm day." For a Sheet or Audit next, say what it is:
"Next: your whole pull day on one slide. Follow before your next pull day."
No save, comment or SPLIT ask, and no line pointing at a pinned sheet.
The same words sit on the last slide and under the workout on the `[sheet]` (rep-slides). Write it without `**`.

## Pinned comment
An arguable this-or-that question about the post, like the owner's viral leg day TikTok (owner, Dec 28 2026):
"Squats or leg press for bigger quads? 👇". Two named lifts (or choices) the post takes a side on, "for [goal]?", then 👇.
One line, no ask, no hashtags. It's the comment bait; the caption keeps the one follow ask.

## TikTok caption
Shorter: the hook line, one line of context, the ask word for word, then 3-5 hashtags as the last line.

## Receipt (print after writing)
```
CAPTION READY  MON rest-too-short
line 1: 98 of 125 characters
ask: one (follow), word for word above the hashtags in IG and TikTok
pinned: this-or-that question, "... for bigger quads? 👇"
hashtags: 4 IG / 4 TikTok
```

## weeks/<monday>.captions.md format
Same `=== DAY | slug ===` headers as the week file. Under each, three `##` sections in this order:
```
=== MON | rest-too-short ===
## Instagram
Your second set isn't weak. Your rest is.
...
Next: I delete 4 of your triceps lifts. Follow before your next arm day.
#legday #gymtips #restbetweensets

## Pinned comment
90 seconds or 3 minutes of rest for bigger legs? 👇

## TikTok
Your 90-second rest is too short. Set two proves it.
Next: I delete 4 of your triceps lifts. Follow before your next arm day.
#gymtok #legday #gymtips
```
A day's 2nd post is TikTok only: its block has just the `## TikTok` section (same day, its own slug, right after the 1st's block).
CI copies each post's block into `output/<week>/<day>-<slug>/caption.md` for REP Master.
