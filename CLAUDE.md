# REP Carousel Generator

Static single-page web app for the Instagram account **@repexplains**. It turns structured slide text plus
uploaded images into branded carousel slides (1080×1350 PNGs), 9:16 Reel slides (1080×1920 PNGs) and an MP4
Reel video. Everything runs in the browser; there is no backend and no build step.

- Live site: https://properwhiteboy.github.io/Rep-carousel/ (GitHub Pages, deploys from `main`, root folder)
- User-facing docs and slide syntax: `README.md` and the in-app "Slide syntax" panel (`#help` in `index.html`).
  Keep both in sync with any syntax change.

## REP brain (read first in every session)

- Content rules live in `.claude/skills/` (load the ones that apply before writing anything):
  `rep-voice` (voice, brand, beliefs, how to ask the owner, anonymity), `rep-hooks`, `rep-slides`,
  `rep-cover-rules`, `rep-reel-rules` (voice.md format), `rep-caption-rules` (captions.md format),
  `rep-weekly-workflow` (files, flow, which week a command means, local render), `rep-motion` (the five new Reel formats: which fits
  which post, how they move, look and sound; load it whenever a Reel is written or changed), `reel-review` (scores the finished
  video out of 100; `/ship` can't merge a Reel under 90).
- Slash commands (also skills; `<day> 2` = that day's 2nd post): `/week <monday>`, `/post <day> [2]`, `/fix <day> [2] <what>`, `/caption <day> [2]`, `/ship <monday>`,
  `/hook-check <day>` (the owner's 7 hook, video, carousel and call-to-action checks, verdict per check),
  `/check <monday> [--after-ship]` (independent subagent checks every post against every skill plus numbers, endings,
  contradictions, images and privacy; `/week` can't say done and `/ship` can't merge until every check passes).
- Ask first (owner, Dec 30 2026): every new post's topic, hook and info come from the owner (`rep-voice` "Ask first"). The rest of `/week`, `/post`, `/fix` and `/caption` runs on full auto.
  Merging stays the owner's: only `/ship`, typed by them, does it.
- When something does need the owner, ask as tappable multiple choice (AskUserQuestion; if it's unavailable or denied, numbered text
  options they can answer in one line). Direct, no fluff, pounds never kg, never call them a beginner.

## Privacy (non-negotiable)

- This repo and its Pages site are PUBLIC. Never commit analytics, API tokens, schedule state, or anything with the
  owner's real name, email, age, job or location. REP is anonymous.
- Private data lives in the PRIVATE repo `rep-data` (analytics JSON, scheduled-post state; API tokens as its Actions
  secrets). Pages code reads it at runtime through the GitHub API with the token in localStorage `rep.ghToken`;
  nothing private is ever served by Pages. Unposted drafts in `weeks/` and `output/` stay public (owner's choice, Dec 2026).
- Never automate comments, follows, likes or DMs. Posting is by hand: REP Master reminds the owner with the files ready
  (owner's choice, Dec 2026: no auto-publishing to Instagram or TikTok).
- Analytics sources (owner's choice): Instagram Graph API and TikTok API, with TikTok CSV exports as the fallback until
  the TikTok app is approved. No Metricool API (free plan).

## Workflow and deployment

- Work on a feature branch, push, open a PR into `main`, merge. Merging to `main` is the deploy: the
  "pages build and deployment" workflow publishes it in about a minute.
  Check the run with `https://api.github.com/repos/properwhiteboy/Rep-carousel/actions/runs?branch=main&per_page=1`.
- "Redeploy" from the owner means: merge to `main` and confirm the live site serves the change.
- After deploying, verify against the live URL (fetch `app.js` and grep for the new code, then run the
  relevant browser test against the live site). Browsers can cache the old page; a hard refresh fixes it.
- Run locally: `python3 -m http.server 8000` in the repo root, open http://localhost:8000.

## Files

- `index.html`: markup for the editor, preview, modals (library, saved carousels, export, confirm dialog).
- `app.js`: all logic in one IIFE (~2000 lines). Sections are marked `// ---------- Name ----------`:
  Brand, Storage helpers, Parser, Text helpers, Shape helpers, Common chrome, Slide renderers, App state,
  Carousel nav, Library modal, Export, Reel video export, Carousels (auto-save / Saved list), Misc.
- `style.css`: app UI styles (not the slides; slides are drawn on canvas).
- `fonts/`: Anton (headlines) and Inter 400/600/700, vendored woff2 from Fontsource.
- `vendor/`: `jszip.min.js` (ZIP export) and `mp4-muxer.js` (MP4 writing), vendored with licenses.
  No CDN dependencies; keep it that way.
- `.nojekyll`: required for GitHub Pages.
- `master/`: REP Master, the owner's phone app (PWA): `index.html`, `app.js`, `style.css`, `sw.js`, `manifest.webmanifest`,
  icons (wordmark letters only). See "REP Master" below.

## Brand rules (apply to every slide)

- Canvas 1080×1350 (`W`, `H`), 80px safe margins (`M`). Content starts at `TOP` (below the header row);
  `BOTTOM = H - M` is the bottom safe line.
- Colours only (constant `C`): cream `#F7EFE3` background, charcoal `#3A3836` headlines/main text, gray
  `#6B6966` body/labels/counter pill, orange `#E8781E` accents/numbers/badges, black `#1E1D1B` rare.
  Tier badge colours (`TIER_COLORS`): F `#6B6966`, D `#8A857E`, C `#B5AFA6`, B `#3A3836`, A `#F2A65A`, S `#E8781E`.
- Headlines Anton (condensed heavy), body Inter regular, labels small caps with wide spacing.
  `**double asterisks**` = bold orange.
- Every slide: `@repexplains` wordmark top-left (optional logo icon before it), slide counter pill top-right.
- No gradients except the orange glow behind a `fit: hero` image; no shadows except the subtle one under badges.
- Never draw or generate REP or any illustration. Only the owner's uploaded images; dashed placeholders in the
  preview until then. Placeholders and missing-field hints appear in the preview only, never in exports.

## Slide types and syntax

Blocks separated by a `---` line; first line is the type in brackets; fields are `key: value`; list fields use
`- ` lines. Types: `[cover]` (title, accent, sub, fit), `[tip]` (number optional, no badge without it; headline, bullets), `[rank]` (number,
name, rating 0–5 halves ok, reason), `[tier]` (letter, verdict), `[tiergroup]` (letter, items as
`- Name: reason`, 1–4), `[reference]` (headline, number, breakdown, labels 1–4), `[cta]` (headline, body,
action), `[explainer]` (label, headline, body, corner),
`[cut]` (verdict deleted|kept, headline, 1-2 items as `- Name: reason`), `[sheet]` (label, headline, 1-8 rows as `- Name: value`;
value DELETED / KEPT draws a stamp; optional image; optional `ask:` = the post's ask under the rows, up to 3 lines). `[cover]` and `[cta]` take `fit: hero`.
Text rules in every field: ` | ` forces a line break; a number keeps the next word on its line
(`NUMBER_TOKEN`); an emoji never starts a line (`EMOJI_ONLY`); typed U+00A0 keeps words together.
The parser (`parse`) reports line numbers, unknown types, misspelled fields ("did you mean"), missing
required fields (`REQUIRED`), bad ratings, tier letters, `fit` and `corner` values.

## How rendering works

- Each slide is drawn with Canvas 2D by `RENDER[type](ctx, f, R)` via `drawSlide`; `renderSlide` wraps it for
  1080×1350. `R` carries `index`, `total`, `exporting`, `reel`, `slot(key)`, `logo()`, `warnings`.
- Text: `wrapRich` (greedy), `wrapBalanced` (canvas version of CSS `text-wrap: balance`; used for all
  headlines via `HEAD_O(...)` with `balance: true`, and cover title/accent), `fitRich` (shrinks to fit, then
  shortens with "…" and adds a warning shown under the slide via `warn`). Internal marker `\u0001…\u0001`
  = bold-charcoal run (tiergroup item names).
- Images: `placeImage(ctx, R, slotKey, box, opts)` scales to fit the box (never crops). `opts.trim` lays out by
  the visible (non-transparent) pixels from `visibleBox` (cached per image). Trimming is used on
  `[reference]` (exercises + target) and 3-item `[tiergroup]` only; other slide types draw the full image.
- `referenceGrid` = fixed-cell exercise grid (440px columns, equal rows, labels 12px under each image);
  used by `[reference]` and by `[tiergroup]` with 3 items. `imageGrid` is the older grid used by
  `[tiergroup]` with 1, 2 or 4 items.
- 9:16 Reel slides (`reelBlob`): the same slide drawn at `REEL_SCALE = 0.905`, centered on a 1080×1920 cream
  frame. With `R.reel`, images that normally bleed off the edge stay inside the margins (except
  `[cover]` bleed, which uses the safe zone via `opts.reelSafe`). All content must stay
  inside Instagram's Reel safe zone: nothing in the top 220px, bottom 400px or right 120px.
- MP4 video (`makeVideo`): WebCodecs H.264 + mp4-muxer, 30 fps, reel 9:16 (slides as cards on charcoal) or
  feed 4:5, swipe / fade-through-background / cut, optional beat sync (BPM, first-beat offset, beats per
  slide, saved per carousel). No audio track; music is added in Instagram.

## Layout decisions the owner asked for (keep them)

- `[cover]` `fit: contain` (default) shows the whole image between the subtitle and the bottom margin;
  `fit: bleed` fills the bottom and runs 70px off the edge (4:5 only; never cropped in 9:16,
  where bleed instead fills the Reel safe zone, `REEL_SAFE_SLIDE`, x 76–1004, bottom 1293 in slide coordinates).
- `[explainer]` `corner`: right (default) / left = small corner image; center = as large as fits below the
  text. Lenient matching ("bottom left" = left, "centre" = center).
- `[reference]`: top section (headline, number, breakdown left; target muscle right) at most 480px tall,
  left column shrinks together if needed; target at most 340×440 and never taller than the left column.
  Grid takes all remaining space; 1 = full width, 2 = side by side, 3 = 2 + 1 centered, 4 = 2×2.
  Breakdown text 41px (20% larger than the original 34px).
  A breakdown with 4+ lines keeps each line whole at 34–24px (`bsz`) and the headline/number shrink instead.
- `- ` lines in `[tip]` / `[tiergroup]` / `[reference]` always go to the list field (`DASH_LIST` in `parse`), so
  `bullets:` / `items:` / `labels:` may be omitted.
- `[tiergroup]` with 3 items: same fixed cells as `[reference]`, rows at least 300px tall including the label;
  item text may shrink to 28px to keep that. "300px" was interpreted as image + label (a 300px image alone
  leaves too little room for the item text); the owner was told and can ask to change it.
- `[tiergroup]` with no image in any slot: exports (and the weekly render) skip the grid and its labels (`textOnly`),
  items start at 52px and use the space down to `BOTTOM`. The editor preview still shows the placeholder grid.
- `[tier]` / `[tiergroup]` badge letters: S A B C D F only.

- `fit: hero` (Dec 2026, from the owner's growth plan): image trimmed and at least half the slide, orange glow, title + accent
  at most 400px tall, sub 46px. `[cta]` hero = centred headline, body 48px, action as an orange pill, big REP. In the Reel the hero
  hook shows everything from frame 0 (`hook_hero`), punch-in then slow zoom.
- `[cut]` cards: image left (55% opacity when deleted) with a tilted stamp, name and reason right. Reel: stamps land one by one.
  One item (Dec 20 2026): name and reason across the top of the card, the image fills the rest, the stamp lands on REP
  (app `cut` n === 1, Reel `cut_one`).
  `sfx()` places REP's scan / reject / approve sounds (synthesised in `sfx_sound`), mixed under the voice.
- `[sheet]` `ask:` (Dec 20 2026; 3 lines since Dec 21): the post's call to action in headline type under the rows; rows shrink to make room (app and Reel).
- No small gray text (owner, Dec 22 2026, hook-check 6): `fit: hero` cover sub 54px bold, `[cut]` reasons 44px semibold and the hero
  `[cta]` body 56px bold are all charcoal (app and Reel: hook sub, card reasons, end-scene body).
- `voice: off` in a voice.md block = silent on purpose: sounds only, no warning.

## App features to keep working

Image library in IndexedDB (`rep-carousel` DB, stores `images` and `carousels`) with categories including REP
expressions; carousel auto-save (working copy in localStorage `rep.work`, saved list in IndexedDB with
localStorage fallback), New / Saved (open, duplicate, delete); Export dialog with Download ZIP (4:5), Download
Reel slides (9:16 ZIP) and Reel video; ZIPs and files named after the cover title in slide order.
Download Reel MP4 (`makeSlidesVideo`) joins the 9:16 slides (`reelCanvas`) into one 1080×1920 MP4 with cuts:
cover 1.5 s, every other slide 2.5 s (`SLIDES_VID_SEC`), named `<cover-title>-reel.mp4`.
Export → Publish slides commits both PNG sets, the 9:16 slides as JPEG quality 90 (`<cover-title>-reel-NN.jpg`,
same canvas as the reel PNG, for TikTok), plus that MP4 to `posts/<cover-title>-<date>/` on `main` via the GitHub
Git Data API (one commit, token in localStorage `rep.ghToken`), which redeploys Pages; `posts/` is
owner content, so never delete or rewrite it in feature branches.
Use the in-page `ask()` dialog, never `confirm()`/`alert()` (blocked in sandboxed hosts).

## Weekly pipeline (repo-driven rendering)

- `library/`: REP images for `image: <name>` lines. Names match files loosely (`libKey`: case, spaces and everything
  after the first dot ignored; largest file wins on duplicates) via `output/library.json`, written by `render-week.js`;
  a name missing from it falls back to `library/<name>.png`. Used (any slide type with image slots; names fill
  `SLOT_DEFS` order, comma-separated). Parsed in `parse` (`COMMON_KEYS`, `LIB_NAME`); the editor loads them via
  `loadLibNames`, and a slot picked in the editor wins (`slotEntry`).
- `weeks/<monday>.txt`: posts under `=== MON | slug ===` headers. Two headers with the same day = two posts, in posting order, two at most.
  The 2nd is TikTok only (`tiktokOnly: true` in the manifest): slides, TikTok JPGs and the TikTok caption; no `video.mp4`, Reel, cover.jpg, voice or
  Instagram caption, and no warnings about them. `REP_ONLY=THU2` names it. Rules: `rep-weekly-workflow` "Two posts a day".
- `scripts/render-week.js`: serves the repo, opens `index.html` in Playwright and calls
  `window.repAutomation.buildPost(src)` (section "Automation" in `app.js`: same `renderSlide` / `reelCanvas` as the
  exports, no logo). Writes `output/<week>/<day>-<slug>/slide-NN.png`, `reel-NN.png`, `reel-NN.jpg` (same 9:16 slide as a
  quality-95 4:4:4 JPG via Pillow with a standard JFIF header (ffmpeg's showed distorted in camera rolls), for TikTok photo posts; manifest field `reelJpg`), `video.mp4` (ffmpeg, cover 2 s,
  cta 2.5 s, others 3 s), `manifest.json`, and `missing.txt` for posts skipped over missing library images.
  Output PNGs are pixel-identical to editor exports (not byte-identical: different PNG encoder call).
- `scripts/animated-reel.py` (Pillow + ffmpeg, runs after `render-week.js` in the workflow): for every post with 2+
  `[tiergroup]` slides writes `output/<week>/<day>-<slug>/reel-animated.mp4` (1080x1920, 30 fps, no audio, about 13-17 s)
  and adds `animatedVideo` / `animatedSeconds` to that post in `manifest.json`. Scenes: hook from `[cover]` (title,
  accent, sub as a pill, first image) -> one scene per tier worst to best with a tier progress tracker -> "THE ONLY S TIER"
  reveal when the top tier has one item -> full tier board + CTA pill ("Comment SPLIT..." when the post mentions SPLIT,
  else the `[cta]` action). Text is centred on its ink box; everything inside the Reel safe zone (x 80-960, y 220-1520).
  Instagram Reels use this file; TikTok photo posts keep using `reel-NN.jpg`.
  Hero images on the hook and S-tier scenes zoom slowly (up to 5%) so held frames keep moving.
- Countdown Reels (owner, Dec 2026: no tiers when a list doesn't need them): a post with fewer than 2 `[tiergroup]` but 2+
  numbered `[tip]` slides (headline = name, first bullet = reason, first image) gets the same Reel as a countdown, highest
  number first: "NUMBER THREE" / "NUMBER TWO" scenes with a 3-2-1 tracker -> "AND NUMBER ONE" reveal -> numbered board.
  Colours: 1 orange, 2 light orange, others charcoal. Voiceover keys are the numbers (`3:`, `2:`, `1:`).
- Story Reels (owner, Dec 13 2026: animated Reels are what works on IG, so every post gets one): any post that is neither
  a tier list nor a countdown gets `StoryReel`: hook -> one scene per `[explainer]` / `[tip]` / `[reference]` / `[rank]` /
  `[tier]` slide (label, headline with `**orange**` runs (last word orange when none is marked), body or bullets one by
  one, image with glow and slow zoom, progress bar top right; 1.6 s + 0.2 s per word, max 5 s) -> CTA scene (headline,
  body, image, action pill). Text sits on its own layer above the glow. A number keeps the next word on its line.
  Voiceover keys are the slide numbers in the post (`s2:`, `s3:` ...) plus `hook:` and `end:`.
- New Reel formats (`scripts/formats/`, Dec 2026; runs after `animated-reel.py`): `weeks/<monday>.reels.md` lists the posts that get one.
  `build.py` reads the post's lifts, reasons, pictures, sets and `[cta]` from the week file, films `<format>.js` (swipe, pick-one,
  pick-two, notifications, chat) in Chromium frame by frame (`film.js`, page = `page.html` + `engine.js` + `base.css`), makes the sounds
  (`sound.py`) and replaces `reel-final.mp4` and `cover.jpg` (a designed thumbnail from the `[cover]` slide, `cover.html` + `cover.js`, not a frame of the video). Also writes `reel-plan.json` (every line, hit and cut with its time) and the
  manifest fields `reelFormat`, `formatHash`, `formatWarnings`. Entry syntax: top of `build.py`. A post without an entry keeps the old Reel;
  one with a mistake keeps it too and shows the reason in `reelWarnings`. Nothing typed into a template.
  Reels stretch and squeeze themselves: each template returns `holds` (moments that can wait), so reading time and voice fit under 25 s.
  `review.py <monday> [DAYS]` scores the finished videos (reel-review; needs `rapidocr-onnxruntime` and `pyspellchecker`); exit 1 under 90.
  `tests/` has each format with 4, 6 and 8 lifts. Outside the render hash of older weeks: edit this folder, not `app.js`,
  `index.html` or `fonts/` (those re-render every older week). An edit to `build.py` re-films every new-format Reel.
- Voiceover: `weeks/<monday>.voice.md` (same `=== DAY | slug ===` headers; lines `hook:`, one per tier letter, `end:`)
  makes the same script also write `reel-voiced.mp4` (manifest `voicedVideo` / `voicedSeconds`): Kokoro TTS, owner's
  voice pick "Deep 3" = 70% am_puck + 30% am_fenrir, speed 1.15, pitch x0.93. Each line starts 0.1 s into its scene and a
  scene stretches only when its line needs it (line + 0.45 s). `REP_FAKE_TTS=1` swaps in timed beeps for local tests.
  The workflow installs Python 3.12, espeak-ng and Kokoro (CPU torch) for this.
- Captions: `weeks/<monday>.captions.md` (same `=== DAY | slug ===` headers; `## Instagram`, `## Pinned comment`,
  `## TikTok` sections per post; format in the `rep-caption-rules` skill).
- `scripts/changed-files.py <before> <after> [--voice-changed]`: lists the files of one post that changed between two
  local renders (pixels for images), for `/fix`. Compare local against local: CI's Chromium anti-aliases differently.
- Posting files (REP Master Phase 2, written by `animated-reel.py` per post): `reel-final.mp4` = the voiced Reel (or the
  animated one when the post has no voice entry) sped up 1.12x (`setpts=PTS/1.12`, `atempo=1.12`; the file the owner
  posts; manifest `finalVideo` / `finalSeconds` / `finalVoiced`); `cover.jpg` = last frame of the hook scene with its ink
  (threshold 90 from cream, so the glow stays out of the box) moved, and scaled down if needed, to the centre of
  Instagram's grid crop (centre 3:4, y 240-1680), wordmark at y 272, Pillow quality 95 / subsampling 0 (manifest `cover`);
  `caption.md` from `weeks/<monday>.captions.md` (manifest `caption` URL and `captions` {instagram, pinned, tiktok}).
  `reelWarnings` (recomputed every run): no voice.md entry, voice keys with no scene, no caption or a missing caption
  section.
- Hook scene title and accent use balanced wrapping (`wrap_balanced`, like the app's `wrapBalanced`): title at most 2
  lines (100px, shrinking to 72), accent at most 3 (170px, down to 110). Before Dec 13 2026 words past 2 title lines were dropped.
  Story Reel headlines and asks (`head_lines`, end scene included) are balanced too (`rich_wrap_balanced`, owner, Dec 28 2026):
  no lone last word.
- Incremental renders: `render-week.js` stores a per-post `hash` (post text, its voice.md block, the library files it
  names, `app.js`, `index.html`, `fonts/`, the Pages URL and a fixed value per render script, `CODE_PINS`: change it only when an
  edit to that script has to re-render every week) and keeps a post's files and manifest entry
  when the hash matches; `animated-reel.py` skips posts whose `reelHash` equals `hash` (and that have reel-final.mp4 and
  cover.jpg). Captions are outside the hash and rewritten every run. `REP_FORCE=1` re-renders everything. The workflow
  therefore passes every week (or the one chosen on manual runs).
- `.github/workflows/render-weeks.yml`: on push to `main` touching `weeks/`, `library/` or the render scripts (or manual), renders changed posts,
  commits `output/`, requests a Pages build and waits for the manifests to be live. `output/` is generated; don't
  hand-edit it.

## REP Master (`/master/`, phone first)

- Live at https://properwhiteboy.github.io/Rep-carousel/master/ (installable: Safari → Share → Add to Home Screen).
  Plain HTML/JS, no build step, no CDNs; reuses `../fonts/`. Bottom tabs: Week, Post, Schedule, Stats, Library.
  Hash routes: `#/week/<monday>`, `#/post/<monday>/<DAY>`, `#/edit/<monday>/<DAY>`, `#/schedule/<monday>`, `#/stats`, `#/library`.
- Public data from Pages (`output/<week>/manifest.json`, `weeks/*.txt|.voice.md|.captions.md`, `output/library.json`,
  `library/`); file URLs are built from the manifest `folder` so local testing works. Private data (schedule, posted
  marks, analytics) only from the PRIVATE repo `rep-data` via the GitHub API with `rep.ghToken`; never cached in
  localStorage (only the token and pending edits are).
- Two posts on one day (owner, Dec 30 2026): two headers with the same day in the week file, file order = posting order, two at
  most. The 2nd is TikTok only (slides + TikTok caption). The 1st keeps the day's old links and keys; the 2nd uses
  `#/post/<monday>/<DAY>/2`, `#/edit/<monday>/<DAY>/2` and `posts.<DAY>2` in the schedule file. Suggested TikTok times are 5+ hours
  apart, the 2nd in the evening. One-post days must stay exactly as they were.
- Status per day: draft (in the week file, not rendered) → rendering (an edit's PR merged, CI running; tracked in
  localStorage `rep.master.pending` and polled: Actions run for the merge sha, then the live manifest's `hash`) →
  rendered → scheduled (a time in `rep-data/schedule/<monday>.json`) → posted (every scheduled platform marked posted; with no
  saved time, every platform of the post, and "Posted on TikTok" when only one is).
- Edits: per-line fields of the post block (other lines untouched; an emptied field or bullet is removed), or the whole
  block as text; voice block; caption sections. Saved as one commit on a `master-edit/*` branch, PR, squash merge, branch
  deleted. Merging is the owner's tap ("Save & render").
- Save all: `navigator.share({ files })` with reel-final.mp4, cover.jpg and the reel JPGs, prefetched when the post
  opens (iOS needs the share call right after the tap). Fallback: downloads.
- Posting is by hand (owner's choice). Reminders: an .ics download with one event per post and platform, an alert at
  the time and a link to the post. Suggested times: `rep-data/analytics/best-times.json` when it exists, else IG 18:00,
  TikTok 19:00.
- Stats tab (`master/stats.js`, loaded on demand): reads `rep-data/analytics/summary.json` and draws plain SVG:
  follower growth by week/month (line per platform, end labels), views per post (bars coloured by platform, dashed
  median), follow conversion (follows per 1,000 views per post and median by format; Instagram only, TikTok has no
  per-video follows), top 5 / bottom 5, Instagram vs TikTok medians, "what works" (format, voiced vs not, Reel vs
  carousel), filters (this week, 4 weeks, month, all; platform; format/voiced), CSV export of the filtered posts,
  tap tooltips. Colours validated with the dataviz palette checker on #FFFAF3: Instagram #D9660F, TikTok #257de0.
- Analytics pipeline lives in `rep-data` (private): `scripts/pull.py` + `.github/workflows/analytics.yml` (daily). Instagram
  Graph API (Instagram Login by default) and TikTok Display API from Actions secrets, TikTok Studio CSVs in
  `imports/tiktok/` as the fallback. Metrics the API refuses are dropped and listed in `analytics/status.json`.
  Platform posts are linked to REP posts by local date (±1 day) and word overlap with the slug, cover and caption,
  which gives type (tier/countdown/story), voiced and format for the breakdowns.
- Test with Playwright on `devices['iPhone 13']`, and mock `https://api.github.com/**` with `page.route` for edit and
  schedule flows (never write to the real repos from a test).

## Conventions when changing things

- Change only what was asked. Other slide types and exports must stay byte-identical: compare SHA-256 of
  every PNG in the 4:5 and 9:16 ZIPs for the example deck and a stress deck, before vs after.
- Apply layout changes to both exports (4:5 and 9:16) and re-check the Reel safe zone with a pixel scan
  (every non-cream pixel inside y 220–1520, x ≤ 960).
- Verify in headless Chromium (Playwright is preinstalled). A useful technique: an init script that wraps
  `CanvasRenderingContext2D.fillText` / `drawImage` to record every text and image box, then check for
  overlaps, text outside the 80px margins, label gaps and cropping. Group text into lines by baseline, not
  glyph boxes.
- Test images should include transparent padding and extreme aspect ratios (very tall / very wide).
- When a request conflicts with the canvas maths (e.g. sizes that can't all fit), implement the closest
  version, state the numbers and the trade-off, and offer the alternative.
- Commit messages and PR descriptions describe what changed and how it was verified.
