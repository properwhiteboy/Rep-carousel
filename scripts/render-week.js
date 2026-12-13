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
// Env: PAGES_BASE_URL (default https://properwhiteboy.github.io/Rep-carousel/).
'use strict';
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
  fs.rmSync(outDir, { recursive: true, force: true });
  if (!fs.existsSync(file)) { console.log(`${week}: no week file, removed output/${week}/`); return { week, removed: true }; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) note('warning', `${week}.txt: week files should be named by their Monday date, like 2026-11-30.txt.`);
  const { posts, problems } = splitWeek(fs.readFileSync(file, 'utf8'), week);
  problems.forEach((p) => note('warning', p));
  fs.mkdirSync(outDir, { recursive: true });

  const manifest = { week, baseUrl: BASE, posts: [], skipped: [] };
  const missingLines = [];
  const seen = new Set();
  for (const p of posts) {
    const folder = `${p.day.toLowerCase()}-${p.slug}`;
    const tag = `${week} ${p.day} ${p.slug}`;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(week) ? addDays(week, DAYS.indexOf(p.day)) : null;
    if (seen.has(folder)) { note('error', `${tag}: duplicate post header, skipped.`); manifest.skipped.push({ day: p.day, slug: p.slug, reason: 'duplicate header' }); continue; }
    seen.add(folder);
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
    fs.mkdirSync(dir, { recursive: true });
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
    makeVideo(dir, res.slides.map((s) => s.type));
    const seconds = res.slides.reduce((t, s) => t + (DURATION[s.type] || DURATION_DEFAULT), 0);
    manifest.posts.push({ day: p.day, date, slug: p.slug, folder: `output/${week}/${folder}/`, slides, video: url('video.mp4'), videoSeconds: seconds, warnings });
    console.log(`${tag}: ${slides.length} slides, ${seconds}s video -> output/${week}/${folder}/`);
  }
  if (missingLines.length) {
    fs.writeFileSync(path.join(outDir, 'missing.txt'),
      `Posts skipped because these images are not in library/ (add a PNG named like the image, e.g. barbell-curl.png, and push again):\n\n${missingLines.join('\n')}\n`);
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return { week, rendered: manifest.posts.length, skipped: manifest.skipped.length };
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
  summary.forEach((s) => console.log(s.removed ? `  ${s.week}: removed` : `  ${s.week}: ${s.rendered} rendered, ${s.skipped} skipped` + (s.skipped ? ` (see output/${s.week}/)` : '')));
})().catch((e) => { console.error(e); process.exit(1); });
