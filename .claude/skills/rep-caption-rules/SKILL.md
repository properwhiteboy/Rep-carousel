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
- ONE ask: comment a keyword (SPLIT for program posts), save, or follow for the next one.
- Up to 5 specific hashtags on the last line. Never #fyp #viral #explorepage. No links.
- No AI tells: no em dashes, no "it's not just X, it's Y", no "let's dive in", no rule-of-three rhythm,
  no stock words (crucial, unlock, elevate, game-changer). Pounds, never kg. No hedge words.
- Anonymity: nothing that identifies the owner (rep-voice).

## Pinned comment
One easy question that invites a one-word or one-line answer, with a search word in it
("What's your rest between leg press sets? 👇"). Not a second ask for the same thing.

## TikTok caption
Shorter: the hook line, one line of context, the ask, 3-5 hashtags. TikTok is a photo post of the
reel-NN.jpg slides, so "swipe" works there.

## Receipt (print after writing)
```
CAPTION READY  MON rest-too-short
line 1: 98 of 125 characters
ask: one (save)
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

## Pinned comment
How long do you actually rest between sets? 👇

## TikTok
Your 90-second rest is too short. Set two proves it.
Save this for leg day.
#gymtok #legday #gymtips
```
CI copies each post's block into `output/<week>/<day>-<slug>/caption.md` for REP Master.
