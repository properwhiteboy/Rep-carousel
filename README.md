# REP Carousel Generator

Single-page web app that turns structured text plus your uploaded images into branded
1080×1350 Instagram carousel slides for **@repexplains**.

- Live, swipeable preview of every slide (auto slide counter)
- Ten slide types: `[cover]`, `[tip]`, `[rank]`, `[tier]`, `[tiergroup]`, `[reference]`, `[cta]`, `[explainer]`, `[cut]`, `[sheet]`
- Image slots per slide; uploads are saved in a browser image library (IndexedDB) with
  categories, including REP expressions (neutral, thinking, friendly, full-body)
- Optional wordmark logo icon
- Carousel management: every carousel auto-saves in the browser (named after its cover title,
  or a name you type). **New** starts a blank carousel and keeps the image library; **Saved**
  lets you open, duplicate or delete past carousels. Refreshing the page never loses work.
- Download all slides as full-size PNGs in a ZIP named after the cover title, or single PNGs
- Reel slides (Export → Download Reel slides): every slide as a 1080×1920 PNG in a ZIP
  (`<cover-title>-reel-01.png`, …). The 4:5 design is scaled to 90.5% and centered vertically on cream,
  so all content stays inside Instagram's Reel safe zone (clear of the top 220px, bottom 400px and
  right 120px). Images that bleed off the edge in the 4:5 version stay inside the margins here.
- Reel MP4 (Export → Reel slides → Download Reel MP4): those same 9:16 slides combined into one
  1080×1920 H.264 video (`<cover-title>-reel.mp4`, 30 fps, no audio): cover 1.5 s, every other slide
  (CTA included) 2.5 s, straight cuts.
- Publish slides (Export → Publish slides): renders every slide in both sizes and commits them in one
  commit to `posts/<cover-title>-<YYYY-MM-DD>/` on `main` (`<cover-title>-01.png` … for 4:5,
  `<cover-title>-reel-01.png` … for 9:16, and the same 9:16 slides as JPEGs at quality 90,
  `<cover-title>-reel-01.jpg` …, for TikTok photo posts, which reject PNG) plus the Reel MP4 as `<cover-title>-reel.mp4`. That push redeploys GitHub Pages, so each slide gets a public
  URL like `https://properwhiteboy.github.io/Rep-carousel/posts/<folder>/<file>.png`; the dialog lists
  them (with Copy all links) and waits until they are live. Publishing the same cover title again on
  the same day replaces that folder. Needs a fine-grained GitHub token limited to the Rep-carousel
  repository with Contents: Read and write; it is stored in that browser's localStorage only
  (Forget token removes it). Each publish adds roughly 1–2 MB per slide to the repo, plus the MP4.
  If the browser can't make video, the slides are still published and the dialog says the MP4 was skipped.
- Reel video export (Export → Reel video): MP4 (H.264, 30 fps) as a 9:16 reel (1080×1920, slides
  on charcoal) or a 4:5 feed video (1080×1350), 2–6 seconds per slide, swipe / fade / cut transitions.
  No audio: add music in Instagram. Made in the browser with WebCodecs, so it needs a recent Chrome
  or Edge, or Safari 17+.
- Beat sync (Export → Reel video → Time per slide → Sync to beat): slide changes land on the beats
  of a song. Type the BPM or tap along to the song (4+ taps), set when the first beat hits in your
  clip, and give each slide a number of beats (Auto picks a count from how long that slide type takes
  to read). ▶ Click plays a metronome at that BPM to check it against the song, and after making the
  video, ▶ Play with beat clicks plays it with a click on every beat (louder on slide changes).
  Settings save with each carousel. The video stays silent: add the same song in Instagram from 0:00
  of the clip.
- "Load example" fills one sample of each slide type

No build step: it is static (`index.html`, `app.js`, `style.css`, local fonts and JSZip in `fonts/` and `vendor/`).

## Run locally

```
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy (GitHub Pages)

Settings → Pages → Build and deployment → Source: **Deploy from a branch** → pick the branch
and `/ (root)` → Save. The site appears at `https://<user>.github.io/Rep-carousel/`.

## Weekly pipeline (automatic rendering)

Write a week of posts as text, push, and GitHub renders everything; the editor above keeps working as before.

1. **Images**: put REP images in `library/` as PNGs named after the image (`barbell-curl.png`). File names are matched loosely: case and surrounding spaces are ignored, and so is everything after the first dot, so `Biceps-cover.png.PNG` is `biceps-cover`. If two files match one name, the largest is used.
   The list of library files the editor uses is `output/library.json`, rebuilt by the render workflow.
2. **Week file**: `weeks/<monday>.txt`, e.g. `weeks/2026-11-30.txt`. Each post starts with a header line
   `=== MON | biceps-tier-list ===` (day MON–SUN, kebab-case slug); everything under it is normal slide
   syntax (see below). Add `image: <name>` (no extension) to a slide to use `library/<name>.png`; several
   names are comma-separated and fill the slide's image slots in order (`[reference]`: target muscle first).
   ```
   === MON | biceps-tier-list ===
   [cover]
   title: Biceps exercises
   accent: **tier list**
   image: barbell-curl
   ---
   [tiergroup]
   letter: S
   items:
   - Barbell Curl: Easy to load heavy
   - Preacher Curl: Big stretch
   image: barbell-curl, preacher-curl

   === WED | preacher-curl-tips ===
   [cover]
   ...
   ```
3. **Push** to `main` (or run **Actions → Render weeks → Run workflow**, optionally for one week). The
   workflow renders the changed weeks (all weeks if `library/` or `scripts/render-week.js` changed) with the real generator page in
   headless Chromium and commits `output/<week>/<day>-<slug>/`: `slide-01.png` … (1080×1350),
   `reel-01.png` … (1080×1920), `reel-01.jpg` … (the same 1080×1920 slides as high-quality JPGs, for
   TikTok photo posts, which reject PNG) and `video.mp4` (the 1080×1920 slides: cover 2 s, CTA 2.5 s, others 3 s,
   no audio). Then it waits until GitHub Pages serves the files.
   Per post it also writes `reel-animated.mp4` and, with a voice entry, `reel-voiced.mp4`, then the files to post:
   `reel-final.mp4` (the voiced Reel, or the animated one without voice, sped up 1.12x), `cover.jpg` (the Reel cover,
   centred for the profile grid's 3:4 crop) and `caption.md` (from `weeks/<monday>.captions.md`). Only posts whose
   text, voice lines or images changed are rendered again; the others keep their files.
4. **Links**: `output/<week>/manifest.json` lists every post (day, date, slug) with the public URL of each
   PNG (`png`, `reel`), reel JPG (`reelJpg`) and the MP4, e.g.
   `https://properwhiteboy.github.io/Rep-carousel/output/2026-11-30/manifest.json`.
5. **Missing images**: a post whose `image:` name isn't in `library/` is skipped (the others still build),
   listed in `output/<week>/missing.txt` and shown as an error in the Actions run. Add the PNG and push again.

6. **Voiceover and captions**: `weeks/<monday>.voice.md` holds the Reel voice lines and
   `weeks/<monday>.captions.md` the Instagram caption, pinned comment and TikTok caption for each post (same
   `=== MON | slug ===` headers; sections `## Instagram`, `## Pinned comment`, `## TikTok`).

   Two posts on one day: write two headers with the same day, in posting order (two at most). The 2nd one is TikTok only: slides and a
   `## TikTok` caption, no Reel, voice or Instagram caption.

7. **Reels**: `weeks/<monday>.reels.md` picks a Reel format per post (`swipe`, `pick-one`, `pick-two`, `notifications`, `chat`) and
   holds the few words only the Reel has; the lifts, reasons and ending come from the week file. Add `reel-voice: on` to a post
   for REP's voice (off by default). The lines each format takes are at the top of `scripts/formats/build.py`.

**With Claude Code**: `/week <monday>` picks, writes, films and checks a whole week without asking you anything,
`/post <day>` does one post, `/fix <day> <what>` changes one post and shows only the slides that changed,
`/caption <day>` writes the captions, and `/ship <monday>` merges and lists what's ready. The rules these follow
are in `.claude/skills/`. A Reel that scores under 90 in `reel-review` can't be shipped.

Run it locally (needs Node, Playwright and ffmpeg): `node scripts/render-week.js 2026-11-30`
(no argument = every week). The editor also understands `image:` lines, so you can preview a post by
pasting it in (without the `===` header).

## REP Master (phone app)

`/master/` (https://properwhiteboy.github.io/Rep-carousel/master/) is a phone-first home base for the week: every day's
cover, status and warnings; each post's final Reel, TikTok slides, cover and captions with copy buttons and one-tap
"Save all to Photos"; light edits that open and merge a PR and show "rendering…" until CI is done; a posting schedule
with calendar reminders; analytics; and the image library. Add it to your Home Screen from Safari's Share menu.
Edits, the schedule and analytics need a fine-grained GitHub token (Settings ⚙︎), stored only on your phone.
Private data (schedule, analytics) lives in a separate private repo, never here.

## Slide syntax

Separate slides with a line containing only `---`. First line of a block is the type in brackets;
fields are `key: value` lines. `**double asterisks**` = bold orange text. ` | ` (a pipe with a space on
each side) in any text field forces a line break there. A number always stays on the same line as the
word after it ("21 sets", "6–10 reps", "5 more days").

Any slide with an image slot can take `image: <name>` to use the `library/` image with that name (see
Weekly pipeline). File names are matched loosely: case and surrounding spaces are ignored, and so is everything after the first dot, so `Biceps-cover.png.PNG` is `biceps-cover`. If two files match one name, the largest is used. An image picked in the editor's slot wins over the `image:` line.

`[cover]` takes an optional `fit`: `contain` (default) shows the whole image, scaled to fit between
the subtitle and the 80px bottom margin, centered and sitting on that margin. `bleed` fills the bottom
and runs off the bottom edge (cropped). The 9:16 Reel slides never crop the cover image;
there `bleed` uses the largest uncropped size the Reel safe zone allows (a little larger than `contain`).

Headlines, cover titles and accents, `[rank]` names and `[tier]` verdicts use balanced line wrapping
(like CSS `text-wrap: balance`): same number of lines, but evenly long, so there are no lonely last
words. An emoji is always kept on the same line as the word before it, and a typed non-breaking space
(U+00A0) keeps two words together.

`[reference]` slides use fixed proportions (1080×1350 base, scaled for 9:16): the top section (headline,
number and breakdown on the left, target-muscle image on the right) is at most 480px tall, shrinking the
left column if needed; the target-muscle image is at most 340×440 and never taller than the left column.
The exercise grid gets all remaining space down to the bottom margin: 1 image = one full-width cell,
2 = side by side, 3 = 2 on top + 1 centered, 4 = 2×2, in 440px-wide columns with equal rows. Images are
trimmed of transparent padding, scaled as large as fits their cell without cropping, and each label sits
12px below its image.

`[tip]` `number:` is optional: leave it out and the slide has no number badge (the headline starts at the
margin).

In `[tip]`, `[tiergroup]` and `[reference]`, lines starting with `- ` always go to the slide's list
(bullets, items, labels), so the `bullets:` / `items:` / `labels:` line can be left out, e.g. `- Name: reason`
lines right under `letter:`. Write one label per line: ` | ` inside a label is a line break in that one
label, not a new label. A `[reference]` breakdown with 4 or more lines (e.g. one exercise per line) keeps
each line whole at the largest size that fits (34px down to 24px) and the headline and number shrink
instead; shorter breakdowns work as before.

`[tiergroup]` slides with 3 items put the images 2 on top and 1 centered below, in 440px-wide cells at
least 300px tall (image + label) that fill the space below the items; images are trimmed of transparent
padding and each label sits 12px below its image. To keep that space, the item text can shrink to 28px.
A `[tiergroup]` with no image in any slot exports as text only: no empty grid or item labels, and the
items start at 52px instead of 40px. If at least one image is set, the grid is drawn as usual.

`[cover]` and `[cta]` take `fit: hero`: REP fills at least half the slide with an orange glow behind him.

`[cut]` stamps exercises DELETED or KEPT (1 or 2 per slide; with 1, the name and reason run across the top and the
image fills the rest of the card with the stamp on it). `[sheet]` puts a whole workout or audit on one slide; the optional
`ask:` line is the post's call to action (up to 3 lines), drawn in headline type under the rows:

```
[cut]
verdict: deleted
headline: Your lower back **quits first**
- Deadlift: Grip and lower back fail before your lats
image: conventional-deadlift
---
[sheet]
label: Screenshot this
headline: The whole **upper day**
- Incline DB press: 2 x 6-10
- Cable fly, 4 sets: KEPT
ask: Which one do you **want back?**
```

`[explainer]` takes an optional `corner`: `right` (default) or `left` puts a small REP image in that
bottom corner; `center` scales it as large as fits between the body text and the 80px bottom margin,
centered horizontally and never cropped or covering text.

```
[cover]
title: 11 back exercises
accent: ranked worst to best
sub: based on science, not vibes
fit: contain
---
[tip]
number: 1
headline: Chest
bullets:
- Keep your **shoulder blades** pinned back and down
---
[rank]
number: 11
name: DB Lat Pulldown
rating: 1.5
reason: Awkward setup and hard to load heavy.
---
[tier]
letter: S
verdict: The best of the best
---
[tiergroup]
letter: B
items:
- Seated Cable Row: Easy to load, but most people cut the stretch short
- Lat Pulldown: Great for beginners, less carryover than pull-ups
---
[reference]
headline: Shoulders
number: 3
breakdown: 1 front · 1 side · 1 rear
labels:
Overhead Press
Lateral Raise
Reverse Fly
---
[cta]
headline: Struggling to **build muscle**?
body: short pitch
action: Comment "GUIDE" and I'll DM you the link
---
[explainer]
label: Quick science
headline: Why mind-muscle connection matters
body: Focusing on the muscle can increase **activation**.
corner: right
```

Fonts: Anton and Inter (SIL Open Font License, via Fontsource). Zip: JSZip (MIT). MP4 writing: mp4-muxer (MIT).
