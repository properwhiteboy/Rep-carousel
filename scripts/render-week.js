#!/usr/bin/env node
// Renders week files (weeks/<monday>.txt) into output/<monday>/<day>-<slug>/ with the real generator page.
//
//   node scripts/render-week.js                 render every week in weeks/
//   node scripts/render-week.js 2026-11-30 ...  render only these weeks (a deleted week file removes its output)
//
// Per post: slide-01.png … (1080x1350), reel-01.png … (1080x1920), reel-01.jpg … (the same 1080x1920 slides as
// high-quality JPGs, for TikTok photo posts, which reject PNG) and video.mp4 (the 1080x1920 slides,
// cover 2 s, CTA 2.5 s, other slides 3 s, no audio). Per week: manifest.json with public Pages URLs,
// and missing.txt when a post was skipped because an "image:" name is not in library/.
// Env: PAGES_BASE_URL (default https://properwhiteboy.github.io/Rep-carousel/), REP_FORCE=1 (re-render every post),
// REP_ONLY=MON[,TUE2] (only these posts; the others keep their files. TUE2 = Tuesday's 2nd post).
//
// Two posts on one day: two headers with the same day, in posting order, two at most. The 2nd is TikTok only: slides
// and the TikTok caption, no video.mp4 and no Reel, "tiktokOnly": true in the manifest.
//
// Only posts whose inputs changed are re-rendered: each manifest entry carries "hash", a SHA-256 of the post's
// text, its voice.md block, the library files it names, the renderer code and fonts, and the Pages URL. A post
// whose hash matches the previous manifest keeps its files and entry (animated-reel.py does the same with
// "reelHash"). Captions (weeks/<monday>.captions.md) are not part of the hash: they never need a render.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const WEEKS = path.join(ROOT, 'weeks');
const OUT = path.join(ROOT, 'output');
const BASE = (process.env.PAGES_BASE_URL || 'https://properwhiteboy.github.io/Rep-carousel/').replace(/\/?$/, '/');
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DURATION = { cover: 2, cta: 2.5 };
const DURATION_DEFAULT = 3;
const GH = !!process.env.GITHUB_ACTIONS;
const FORCE = !!process.env.REP_FORCE;
// REP_ONLY=MON,TUE2: touch only these posts; every other post keeps its previous files and entry (used by /fix).
const ONLY = (process.env.REP_ONLY || '').toUpperCase().split(/[\s,]+/).filter(Boolean);
// Everything that changes how a post renders. A change to app.js, index.html or fonts/ re-renders every post once.
// The two scripts count with a fixed value (their hash on Dec 30, 2026, before two posts a day), so an edit that doesn't
// change the pictures or Reels leaves the older weeks alone (owner). When an edit does have to re-render everything,
// change the value here, e.g. to 'v2'.
const CODE_FILES = ['app.js', 'index.html', 'scripts/render-week.js', 'scripts/animated-reel.py'];
const CODE_PINS = {
  'scripts/render-week.js': 'c65904ac8e4483802dc6a840190767c89ffc86829170b2fc8abb4ef257faf08d',
  'scripts/animated-reel.py': 'ed14c4d257d865ad547d61994d2e99dd5fe80138b963f8c65c6a2541a068bbef',
};

const note = (kind, msg) => console.log(GH ? `::${kind}::${msg}` : `${kind.toUpperCase()}: ${msg}`);
const pad = (n) => String(n).padStart(2, '0');

// "=== MON | biceps-tier-list ===" headers split a week file into posts.
function splitWeek(text, week) {
  const posts = [], problems = [];
  let cur = null;
  text.replace(/\r\n?/g, '\n').split('\n').forEach((line, n) => {
    const h = line.match(/^\s*={3,}\s*(.*?)\s*={3,}\s*$/);
    if (!h) {
      if (cur) cur.lines.push(line);
      else if (line.trim()) problems.push(`${week}.txt line ${n + 1}: text before the first "=== DAY | slug ===" header was ignored.`);
      return;
    }
    const m = h[1].match(/^([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9]+(?:-[a-z0-9]+)*)$/);
    const day = m && m[1].toUpperCase();
    if (!m || !DAYS.includes(day)) {
      problems.push(`${week}.txt line ${n + 1}: header "${line.trim()}" should look like "=== MON | biceps-tier-list ===" (day MON–SUN, kebab-case slug). That post was skipped.`);
      cur = null;
      return;
    }
    cur = { day, slug: m[2], line: n + 1, lines: [] };
    posts.push(cur);
  });
  return { posts: posts.map((p) => ({ ...p, src: p.lines.join('\n') })), problems };
}

const sha = (...parts) => { const h = crypto.createHash('sha256'); parts.forEach((p) => h.update(p).update('\0')); return h.digest('hex'); };

let CODE_HASH = null;
function codeHash() {
  if (CODE_HASH) return CODE_HASH;
  const fonts = fs.readdirSync(path.join(ROOT, 'fonts')).sort().map((f) => path.join('fonts', f));
  CODE_HASH = sha(BASE, ...[...CODE_FILES, ...fonts].map((f) => f + ':' + (CODE_PINS[f] || sha(fs.readFileSync(path.join(ROOT, f))))));
  return CODE_HASH;
}

// Same loose matching as the app (libKey): case, spaces and everything after the first dot ignored; largest wins.
const libKey = (name) => String(name).split('.')[0].replace(/\s+/g, '').toLowerCase();
let LIB_FILES = null;
function libFile(name) {
  if (!LIB_FILES) {
    LIB_FILES = new Map();
    const dir = path.join(ROOT, 'library');
    (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).forEach((f) => {
      const p = path.join(dir, f), k = libKey(f), cur = LIB_FILES.get(k);
      if (fs.statSync(p).isFile() && (!cur || fs.statSync(p).size > fs.statSync(cur).size)) LIB_FILES.set(k, p);
    });
  }
  return LIB_FILES.get(libKey(name)) || null;
}
const imageNames = (src) => [...src.matchAll(/^\s*image\s*:\s*(.+)$/gim)].flatMap((m) => m[1].split(',').map((x) => x.trim()).filter(Boolean));

// "=== DAY | slug ===" blocks of a side file (voice.md, captions.md) keyed "MON|slug".
function sideBlocks(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  let cur = null;
  fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n').split('\n').forEach((line) => {
    const h = line.match(/^\s*={3,}\s*([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9-]+)\s*={3,}\s*$/);
    if (h) { cur = `${h[1].toUpperCase()}|${h[2]}`; out[cur] = ''; } else if (cur) out[cur] += line + '\n';
  });
  Object.keys(out).forEach((k) => { out[k] = out[k].trim(); });
  return out;
}

function postHash(p, voice, second) {
  const imgs = imageNames(p.src).map((n) => { const f = libFile(n); return n + ':' + (f ? sha(fs.readFileSync(f)) : 'missing'); });
  return sha(codeHash(), p.src.trim(), voice || '', ...imgs, ...(second ? ['tiktok-only'] : []));
}

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function serve() {
  const types = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((res) => server.listen(0, '127.0.0.1', () => res(server)));
}

// output/library.json lists the files in library/ with their sizes. The generator page reads it to match
// "image:" names loosely (case, spaces and anything after the first dot ignored; largest file wins).
function writeLibraryIndex() {
  const dir = path.join(ROOT, 'library');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && fs.statSync(path.join(dir, f)).isFile()) : [];
  fs.mkdirSync(OUT, { recursive: true });
  const list = files.sort().map((f) => ({ file: f, bytes: fs.statSync(path.join(dir, f)).size }));
  fs.writeFileSync(path.join(OUT, 'library.json'), JSON.stringify({ files: list }, null, 2) + '\n');
}

// High-quality baseline JPG of a reel PNG: quality 95 with full-resolution colour (4:4:4) so the orange
// text and thin lines stay sharp. Written by Pillow so the file has a standard JFIF header: ffmpeg's mjpeg
// output has none, and phone camera rolls showed those slides distorted (owner, Dec 12 2026).
function makeJpg(png, jpg) {
  execFileSync(process.env.PYTHON || 'python3', ['-c',
    'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=95, subsampling=0, dpi=(72, 72))',
    png, jpg], { stdio: 'inherit' });
}

function makeVideo(dir, types) {
  const args = ['-y', '-loglevel', 'error'];
  types.forEach((t, i) => args.push('-loop', '1', '-framerate', '30', '-t', String(DURATION[t] || DURATION_DEFAULT), '-i', path.join(dir, `reel-${pad(i + 1)}.png`)));
  const chain = types.map((_, i) => `[${i}:v]`).join('') + `concat=n=${types.length}:v=1:a=0,format=yuv420p[v]`;
  args.push('-filter_complex', chain, '-map', '[v]', '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-movflags', '+faststart', '-an', path.join(dir, 'video.mp4'));
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
}

async function renderWeek(page, week) {
  const file = path.join(WEEKS, week + '.txt');
  const outDir = path.join(OUT, week);
  if (!fs.existsSync(file)) { fs.rmSync(outDir, { recursive: true, force: true }); console.log(`${week}: no week file, removed output/${week}/`); return { week, removed: true }; }
  let prev = { posts: [] };
  try { prev = JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8')); } catch (e) { /* first render */ }
  const voice = sideBlocks(path.join(WEEKS, week + '.voice.md'));
  const keep = new Set();
  let reused = 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) note('warning', `${week}.txt: week files should be named by their Monday date, like 2026-11-30.txt.`);
  const { posts, problems } = splitWeek(fs.readFileSync(file, 'utf8'), week);
  problems.forEach((p) => note('warning', p));
  fs.mkdirSync(outDir, { recursive: true });

  const manifest = { week, baseUrl: BASE, posts: [], skipped: [] };
  const missingLines = [];
  const seen = new Set(), perDay = {};
  for (const p of posts) {
    const folder = `${p.day.toLowerCase()}-${p.slug}`;
    const tag = `${week} ${p.day} ${p.slug}`;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(week) ? addDays(week, DAYS.indexOf(p.day)) : null;
    if (seen.has(folder)) { note('error', `${tag}: duplicate post header, skipped.`); manifest.skipped.push({ day: p.day, slug: p.slug, reason: 'duplicate header' }); continue; }
    seen.add(folder);
    const nth = perDay[p.day] = (perDay[p.day] || 0) + 1, second = nth === 2;
    if (nth > 2) { note('error', `${tag}: post ${nth} on ${p.day}, skipped. Two a day is the max.`); manifest.skipped.push({ day: p.day, slug: p.slug, reason: 'more than two posts on this day' }); continue; }
    const hash = postHash(p, voice[`${p.day}|${p.slug}`], second);
    const old = prev.posts.find((e) => e.day === p.day && e.slug === p.slug);
    const other = ONLY.length && !ONLY.includes(p.day + (second ? '2' : ''));
    if (old && fs.existsSync(path.join(outDir, folder, 'slide-01.png')) && (other || (!FORCE && old.hash === hash))) {
      manifest.posts.push(old); keep.add(folder); reused++;
      console.log(`${tag}: unchanged, kept`);
      continue;
    }
    const res = await page.evaluate((src) => window.repAutomation.buildPost(src), p.src);
    // generator messages carry line numbers relative to the post; shift them to the week file
    const errors = res.errors.map((e) => e.replace(/\b(line|Line) (\d+)/g, (_, w, n) => `${w} ${+n + p.line}`));
    errors.forEach((e) => note('warning', `${tag}: ${e}`));
    if (res.missing.length) {
      note('error', `${tag}: skipped, missing from library/: ${res.missing.join(', ')}`);
      missingLines.push(`${p.day} | ${p.slug}: ${res.missing.join(', ')}`);
      manifest.skipped.push({ day: p.day, slug: p.slug, reason: 'missing images', missing: res.missing });
      continue;
    }
    if (!res.slides.length) {
      note('error', `${tag}: skipped, no slides.`);
      manifest.skipped.push({ day: p.day, slug: p.slug, reason: 'no slides', errors });
      continue;
    }
    const dir = path.join(outDir, folder);
    fs.rmSync(dir, { recursive: true, force: true });   // no stale slide-09.png when a post gets shorter
    fs.mkdirSync(dir, { recursive: true });
    keep.add(folder);
    const url = (f) => `${BASE}output/${week}/${folder}/${f}`;
    const warnings = [...errors];
    const slides = res.slides.map((s, i) => {
      const n = pad(i + 1);
      fs.writeFileSync(path.join(dir, `slide-${n}.png`), Buffer.from(s.png.split(',')[1], 'base64'));
      fs.writeFileSync(path.join(dir, `reel-${n}.png`), Buffer.from(s.reel.split(',')[1], 'base64'));
      makeJpg(path.join(dir, `reel-${n}.png`), path.join(dir, `reel-${n}.jpg`));
      s.warnings.forEach((w) => warnings.push(`Slide ${i + 1} [${s.type}]: ${w}`));
      if (s.empty.length) warnings.push(`Slide ${i + 1} [${s.type}]: no image for ${s.empty.join(', ')} (left blank).`);
      return { n: i + 1, type: s.type, png: url(`slide-${n}.png`), reel: url(`reel-${n}.png`), reelJpg: url(`reel-${n}.jpg`) };
    });
    warnings.slice(errors.length).forEach((w) => note('warning', `${tag}: ${w}`));
    const base = { day: p.day, date, slug: p.slug, folder: `output/${week}/${folder}/`, hash, slides };
    if (second) {
      manifest.posts.push({ ...base, tiktokOnly: true, warnings });
      console.log(`${tag}: ${slides.length} slides, TikTok only -> output/${week}/${folder}/`);
      continue;
    }
    makeVideo(dir, res.slides.map((s) => s.type));
    const seconds = res.slides.reduce((t, s) => t + (DURATION[s.type] || DURATION_DEFAULT), 0);
    manifest.posts.push({ ...base, video: url('video.mp4'), videoSeconds: seconds, warnings });
    console.log(`${tag}: ${slides.length} slides, ${seconds}s video -> output/${week}/${folder}/`);
  }
  // folders of posts that were removed, renamed or are now skipped
  fs.readdirSync(outDir).filter((d) => fs.statSync(path.join(outDir, d)).isDirectory() && !keep.has(d))
    .forEach((d) => { fs.rmSync(path.join(outDir, d), { recursive: true, force: true }); console.log(`${week}: removed stale output/${week}/${d}/`); });
  fs.rmSync(path.join(outDir, 'missing.txt'), { force: true });
  if (missingLines.length) {
    fs.writeFileSync(path.join(outDir, 'missing.txt'),
      `Posts skipped because these images are not in library/ (add a PNG named like the image, e.g. barbell-curl.png, and push again):\n\n${missingLines.join('\n')}\n`);
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return { week, rendered: manifest.posts.length - reused, reused, skipped: manifest.skipped.length };
}

(async () => {
  let weeks = process.argv.slice(2).map((a) => path.basename(a).replace(/\.txt$/, ''));
  if (!weeks.length) {
    const files = fs.existsSync(WEEKS) ? fs.readdirSync(WEEKS).filter((f) => f.endsWith('.txt')).map((f) => f.slice(0, -4)) : [];
    const stale = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((d) => !files.includes(d) && fs.statSync(path.join(OUT, d)).isDirectory()) : [];
    weeks = [...files, ...stale].sort();
  }
  writeLibraryIndex();
  const server = await serve();
  const browser = await chromium.launch();
  const summary = [];
  try {
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', (e) => note('warning', `page error: ${e.message}`));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await page.waitForFunction(() => window.repAutomation);
    for (const w of weeks) summary.push(await renderWeek(page, w));
  } finally {
    await browser.close();
    server.close();
  }
  console.log('\nSummary:');
  summary.forEach((s) => console.log(s.removed ? `  ${s.week}: removed` : `  ${s.week}: ${s.rendered} rendered, ${s.reused} unchanged, ${s.skipped} skipped` + (s.skipped ? ` (see output/${s.week}/)` : '')));
})().catch((e) => { console.error(e); process.exit(1); });
