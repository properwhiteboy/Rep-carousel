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
- ONE ask, and it is the caption's LAST line, word for word the post's ask (10/10 call to action below).
  No other ask anywhere in the caption ("Save this", "Defend X in the comments", "Swipe for the rules" all go).
- Up to 5 specific hashtags on their own line just ABOVE the ask. Never #fyp #viral #explorepage. No links.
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
The post's ask again, word for word: a different question here would be a second action.

## TikTok caption
Shorter: the hook line, one line of context, 3-5 hashtags, then the ask as the last line, word for word.

## Receipt (print after writing)
```
CAPTION READY  MON rest-too-short
line 1: 98 of 125 characters
ask: one (follow), last line of IG, pinned and TikTok, word for word
hashtags: 4 IG / 4 TikTok
```

## weeks/<monday>.captions.md format
Same `=== DAY | slug ===` headers as the week file. Under each, three `##` sections in this order:
```
=== MON | rest-too-short ===
## Instagram
Your second set isn't weak. Your rest is.
...
#legday #gymtips #restbetweensets
Next: I delete 4 of your triceps lifts. Follow before your next arm day.

## Pinned comment
Next: I delete 4 of your triceps lifts. Follow before your next arm day.

## TikTok
Your 90-second rest is too short. Set two proves it.
#gymtok #legday #gymtips
Next: I delete 4 of your triceps lifts. Follow before your next arm day.
```
CI copies each post's block into `output/<week>/<day>-<slug>/caption.md` for REP Master.
