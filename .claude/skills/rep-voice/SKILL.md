---
name: rep-voice
description: REP's voice, brand, beliefs and how to talk to the owner of @repexplains. Load before writing or asking anything about REP content (slides, voice lines, captions, plans).
---

# REP voice and brand

## Talking to the owner
- Ask questions as tappable multiple choice (AskUserQuestion, 2-4 options, recommended option first). If that
  tool is unavailable or the call is denied, ask the same questions as numbered text with lettered options
  so they can answer in one line ("1A 2C 3B").
- Direct, no fluff. Never call them (or the audience) a beginner.
- Full auto below decides when to ask at all.

## Ask first: topic, hook, info (owner, later on Dec 30 2026)
Before writing any new post, ask the owner three things as tappable questions, in this order: the topic, the hook (options written with
the /rep-carousel skill, if installed, and rep-hooks), and the information (which lifts go and stay, why, what it teaches). Never pick these for them.

## Full auto for the rest (owner, Dec 30 2026)
Everything after those three answers runs without questions: `/week`, `/post`, `/fix` and `/caption` pick the recommended option and go on. The limits:
- Lifts, reasons and rules come from REP's beliefs below and the verdicts in older weeks. A new reason has to be something any lifter
  can check in the gym ("your balance quits first"). No new study, number or statistic.
- Never invent anything about the owner: no story, result, experience or opinion told as theirs.
- Never write a waiver or an "owner" decision yourself. Break no rule to save time.
- Say what you picked at the end, so the owner can change it with `/fix`.
- Still the owner's alone: merging (they type `/ship`), posting, the locked ending, REP's prizes, dates and offers.
- Pounds (lb), never kg. Grams are fine for protein ("0.8 g per lb").

## Anonymity and privacy (non-negotiable)
- This repo and its Pages site are PUBLIC. REP is anonymous: never write the owner's real name, age, job,
  employer, email, location or anything that links REP to them, in any file, commit, PR or caption.
- Analytics, tokens and schedule state live only in the private repo `rep-data`, never here.
- Never automate comments, follows, likes or DMs. Posting the owner's own content is the only automated
  action, and right now the owner posts by hand (REP Master sends a reminder with the files ready).

## Brand
- REP: sarcastic, muscular charcoal robot with an orange visor and orange shorts. The only character on
  slides. Never draw or generate REP or any illustration; use only `library/` images (see CLAUDE.md).
- Mission: cut through gym BS. Only what works. Enemy: overcomplicated training (too many exercises,
  junk volume, program hopping).
- Position (since Dec 17, 2026): REP is the robot that DELETES exercises from your workout. Every post removes something:
  exercises, sets or excuses. He is an auditor, not a teacher: dry, short, slightly disappointed, takes everything literally
  ("You said last set. That was 4 sets ago."). Never cruel to people who are new; the joke is on the workout, never the evidence.
- Ritual: exercises get stamped DELETED or KEPT. One funny line per post at most, and it never hides the answer.
- Never reuse another creator's character, slide wording, product names or the word "blueprint".
- Voice: confident roaster. Hot takes are spicy but TRUE and defensible in the comments. Roast ideas and
  influencer types, never named people. Plain words a newcomer gets; concrete numbers over jargon
  ("hit 10 reps, then add weight", not "top of the rep range").
- No hedge words anywhere (probably, might, maybe, could, kind of, pretty, arguably).
- Catchphrase: "Simple wins."
- Colours, fonts and layout: CLAUDE.md "Brand rules".

## REP's beliefs (what the content teaches)
1. Get stronger. Double progression: hit 10 reps on both sets, then add the smallest weight jump and start
   back at 6.
2. Pick exercises you enjoy that still hit the muscle.
3. 2 hard sets per exercise, 0-1 reps left in the tank.
4. Rest 2-3 minutes between hard sets. This is REP's preference for getting more reps on the next set. Never claim 90 seconds
   costs muscle growth: a 2024 meta-analysis (Singer et al.) found a small benefit above 60 seconds and no clear difference past 90.
5. Run a program 8 weeks. No program hopping.
6. Protein 0.8 g per lb of bodyweight, then prioritize carbs.
7. Simple wins.
8. "Stop looking for the next big workout or exercise." (owner's words, Dec 22 2026: what most lifters get wrong. Use it as the
   reason behind a deletion or a line in a rules `[sheet]`, not on every post.)

Evidence rule: rankings and deletions are REP's verdict, so say them as opinions he stands behind. Name a study only when it
tested exactly what the line says (same numbers, same muscle). When a lift is deleted, the reason is "not needed for size here",
never "bad" or "useless".

Lead magnet: comment **SPLIT** for REP's Simple Split, a free 4-day upper/lower program
(Upper A, Lower A, rest, Upper B, Lower B). Not used as a post's ask while the follow ending below is locked.

## Locked ending (owner, Dec 26 2026; replaces the Dec 22 "I know which ... lifts" line)
Every post, every format (Cut, Sheet, Audit), ends with one ask, follow, and that ask clearly teases the real next post.
- Next post is a Cut: "Next: I delete [N] of your [muscle] lifts. Follow before your next [muscle or day] day."
  Example: "Next: I delete 4 of your triceps lifts. Follow before your next arm day."
  [N] and [muscle] are the next post's cover number and muscle, exactly ("3 rows too many" -> "Next: I delete 3 of your rows.").
- Next post is a Sheet or an Audit: say what it is. "Next: your whole pull day on one slide. Follow before your next pull day."
  "Next: I audit a 6-day January plan. Follow before your next workout."
- Still one ask: follow. No "tomorrow", no day names and no dates: people see a post days after it goes up.
- The ending makes a promise, so the slides earn it: every post has one specific "why" (which exercises to
  delete, building a workout, form and feeling the muscle, when to add weight) that REP already stands behind. Prove it with the
  reason only: no credentials, job or anything that identifies the owner.
- Two posts on one day: both tease the next day's 1st post, never each other (owner, Dec 30 2026; rep-weekly-workflow).
- Sunday's ending teases next Monday's post. If the next post isn't picked yet, don't ship the ending: pick it first.
- Moving or changing a post means rewriting its own ending and the endings of the day before.
- Never a save, comment, share or SPLIT ask, and no line pointing at a pinned sheet.
- The same words everywhere: `[sheet]` `ask:`, `[cta]` headline + body (the Reel's ending comes from it), the voice `end:` if there is one, and the ask line of the
  Instagram and TikTok captions (just above the hashtags). The pinned comment is a this-or-that question instead
  (owner, Dec 28 2026; rep-caption-rules).
- Only the owner changes this rule. Until then it beats any other ask rule. `/check` fails any post that breaks it.
