// REP Master: phone-first home base for @repexplains (week overview, post files, light edits, schedule, analytics,
// library). Plain JS, no build step, no CDNs. Public data comes from this Pages site (output/, weeks/, library/);
// private data (schedule, posted marks, analytics) comes from the PRIVATE repo rep-data through the GitHub API with
// the token in localStorage "rep.ghToken". Nothing private is ever stored in this repo or served by Pages.
(() => {
  'use strict';

  // ---------- config ----------
  const ROOT = new URL('../', location.href).href;          // site root (…/Rep-carousel/)
  const OWNER = /\.github\.io$/.test(location.hostname) ? location.hostname.split('.')[0] : 'properwhiteboy';
  const REPO = `${OWNER}/Rep-carousel`;
  const DATA_REPO = `${OWNER}/rep-data`;
  const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const DAY_NAMES = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' };
  const PLATFORMS = [['ig', 'Instagram'], ['tt', 'TikTok']];
  const DEFAULT_TIMES = { ig: '18:00', tt: '19:00' };      // until rep-data/analytics/best-times.json exists
  const MIN_GAP = 5 * 60;                                   // minutes between two TikToks on one day
  const LAST_TIME = 23 * 60;                                // never suggest a 2nd post after 23:00
  const TOKEN_KEY = 'rep.ghToken';
  const PENDING_KEY = 'rep.master.pending';

  // ---------- tiny helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); };
  const thisMonday = () => mondayOf(new Date());
  const todayDay = () => DAYS[(new Date().getDay() + 6) % 7];
  const fmtWeek = (w) => { const a = parseIso(w), b = parseIso(addDays(w, 6)); const m = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); return `${m(a)} – ${m(b)}`; };
  const token = () => localStorage.getItem(TOKEN_KEY) || '';
  const libKey = (name) => String(name).split('.')[0].replace(/\s+/g, '').toLowerCase();

  function toast(msg, ms = 2600) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms);
  }

  // ---------- fetching ----------
  async function getJSON(url) {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return r.json();
  }
  async function getText(url) {
    const r = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return r.text();
  }

  // GitHub REST API with the owner's token (repo contents, PRs, Actions).
  async function gh(path, { method = 'GET', body, accept } = {}) {
    if (!token()) throw Object.assign(new Error('Add your GitHub token in Settings first.'), { status: 401 });
    const r = await fetch('https://api.github.com/' + path.replace(/^\//, ''), {
      method, cache: 'no-store',
      headers: { Authorization: 'Bearer ' + token(), Accept: accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (r.status === 404 && method === 'GET') return null;
    if (!r.ok) {
      let msg = `${r.status}`; try { msg += ': ' + (await r.json()).message; } catch (e) { /* no body */ }
      throw Object.assign(new Error(`GitHub ${method} ${path.split('?')[0]} failed (${msg})`), { status: r.status });
    }
    return r.status === 204 ? null : (accept && accept.includes('raw') ? r.text() : r.json());
  }
  const b64decode = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
  function b64encode(text) {
    const bytes = new TextEncoder().encode(text); let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  async function ghFile(repo, path, ref = 'main') {
    const f = await gh(`repos/${repo}/contents/${path}?ref=${ref}`);
    return f ? { text: b64decode(f.content), sha: f.sha } : null;
  }
  // rep-data is private state: commit straight to its main branch.
  async function putDataFile(path, obj, message) {
    const cur = await gh(`repos/${DATA_REPO}/contents/${path}?ref=main`).catch(() => null);
    return gh(`repos/${DATA_REPO}/contents/${path}`, { method: 'PUT', body: { message, content: b64encode(JSON.stringify(obj, null, 2) + '\n'), sha: cur ? cur.sha : undefined } });
  }
  async function dataJSON(path) {
    if (!token()) return null;
    const f = await ghFile(DATA_REPO, path).catch(() => null);
    return f ? JSON.parse(f.text) : null;
  }

  // Edits to the public repo: one commit on a new branch, a PR, then merge it (merging to main starts the render).
  async function commitViaPR(files, title, body) {
    const base = await gh(`repos/${REPO}/git/ref/heads/main`);
    const baseCommit = await gh(`repos/${REPO}/git/commits/${base.object.sha}`);
    const tree = await gh(`repos/${REPO}/git/trees`, { method: 'POST', body: { base_tree: baseCommit.tree.sha, tree: files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', content: f.text })) } });
    const commit = await gh(`repos/${REPO}/git/commits`, { method: 'POST', body: { message: title, tree: tree.sha, parents: [base.object.sha] } });
    const branch = `master-edit/${Date.now().toString(36)}`;
    await gh(`repos/${REPO}/git/refs`, { method: 'POST', body: { ref: `refs/heads/${branch}`, sha: commit.sha } });
    const pr = await gh(`repos/${REPO}/pulls`, { method: 'POST', body: { title, head: branch, base: 'main', body } });
    const merged = await gh(`repos/${REPO}/pulls/${pr.number}/merge`, { method: 'PUT', body: { merge_method: 'squash' } });
    gh(`repos/${REPO}/git/refs/heads/${branch}`, { method: 'DELETE' }).catch(() => {});
    return { pr: pr.number, sha: merged.sha, url: pr.html_url };
  }

  // ---------- week files ----------
  const HEADER = /^\s*={3,}\s*([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9]+(?:-[a-z0-9]+)*)\s*={3,}\s*$/;
  function splitBlocks(text) {
    const lines = (text || '').replace(/\r\n?/g, '\n').split('\n'), out = [];
    lines.forEach((l, i) => {
      const m = l.match(HEADER);
      if (m) { if (out.length) out[out.length - 1].end = i; out.push({ day: m[1].toUpperCase(), slug: m[2], start: i, end: lines.length }); }
    });
    return out.map((b) => ({ ...b, body: lines.slice(b.start + 1, b.end).join('\n').replace(/\s+$/, '') }));
  }
  // The posts of one day in posting order (file order), two at most. The 2nd one is TikTok only.
  const dayBlocks = (blocks, day) => blocks.filter((b, i) => b.day === day && blocks.findIndex((x) => x.day === day && x.slug === b.slug) === i);
  // Replace (or append) one "=== DAY | slug ===" block in a side file, keeping everything else as is.
  function setBlock(text, day, slug, body) {
    const lines = (text || '').replace(/\r\n?/g, '\n').split('\n');
    const b = splitBlocks(text).find((x) => x.day === day && x.slug === slug);
    const block = [`=== ${day} | ${slug} ===`, ...body.replace(/\s+$/, '').split('\n'), ''];
    if (b) { lines.splice(b.start, b.end - b.start, ...block); return lines.join('\n').replace(/\n{3,}$/, '\n\n'); }
    return (text ? text.replace(/\s*$/, '\n\n') : '') + block.join('\n');
  }
  function slidesOf(src) {
    return src.split(/^\s*---\s*$/m).map((b) => {
      const t = (b.match(/^\s*\[(\w+)\]/m) || [])[1];
      const f = { type: t ? t.toLowerCase() : '', items: [], images: [] };
      b.split('\n').forEach((l) => {
        if (/^\s*-\s/.test(l)) f.items.push(l.replace(/^\s*-\s+/, ''));
        else { const kv = l.match(/^\s*([A-Za-z]+)\s*:\s*(.*)$/); if (kv) f[kv[1].toLowerCase()] = kv[2].trim(); }
      });
      if (f.image) f.images = f.image.split(',').map((x) => x.trim()).filter(Boolean);
      return f;
    }).filter((s) => s.type);
  }
  function postType(src) {
    const sl = slidesOf(src);
    if (sl.filter((s) => s.type === 'tiergroup' && s.letter && s.items.length).length >= 2) return 'tier';
    if (sl.filter((s) => s.type === 'tip' && /^\d+$/.test(s.number || '') && s.headline).length >= 2) return 'countdown';
    return 'story';
  }
  const plain = (t) => String(t || '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/ \| /g, ' ').trim();
  function coverLine(src) {
    const c = slidesOf(src).find((s) => s.type === 'cover');
    return c ? [plain(c.title), plain(c.accent)].filter(Boolean).join(' ') : '';
  }
  // voice keys the Reel has (for a new voice entry)
  function voiceKeys(src) {
    const sl = slidesOf(src), type = postType(src);
    if (type === 'tier') return ['hook', ...'FDCBAS'.split('').filter((L) => sl.some((s) => s.type === 'tiergroup' && (s.letter || '').toUpperCase().startsWith(L))), 'end'];
    if (type === 'countdown') return ['hook', ...sl.filter((s) => s.type === 'tip' && /^\d+$/.test(s.number || '')).map((s) => s.number).sort((a, b) => b - a), 'end'];
    return ['hook', ...sl.map((s, i) => (['explainer', 'tip', 'reference', 'rank', 'tier', 'cut', 'sheet'].includes(s.type) ? 's' + (i + 1) : null)).filter(Boolean), 'end'];
  }

  // ---------- data model ----------
  const cache = { weeks: {}, library: null, best: undefined };
  const pending = () => { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '{}'); } catch (e) { return {}; } };
  const pendKey = (week, day, n) => `${week}|${day}${n === 2 ? '|2' : ''}`;
  const setPending = (p) => localStorage.setItem(PENDING_KEY, JSON.stringify(p));

  async function loadWeek(week, force) {
    if (cache.weeks[week] && !force) return cache.weeks[week];
    const [manifest, text, voice, captions, schedule] = await Promise.all([
      getJSON(`${ROOT}output/${week}/manifest.json`).catch(() => null),
      (token() ? ghFile(REPO, `weeks/${week}.txt`).then((f) => f && f.text).catch(() => null) : Promise.resolve(null))
        .then((t) => t != null ? t : getText(`${ROOT}weeks/${week}.txt`).catch(() => null)),
      getText(`${ROOT}weeks/${week}.voice.md`).catch(() => null),
      getText(`${ROOT}weeks/${week}.captions.md`).catch(() => null),
      dataJSON(`schedule/${week}.json`),
    ]);
    const blocks = splitBlocks(text), vb = splitBlocks(voice), cb = splitBlocks(captions);
    const pend = pending();
    const makePost = (day, n, two, b, entry, skipped, extra) => {
      // 1st post: the day's old keys and links ("THU", "#/post/<week>/THU"). 2nd post: "THU2", "#/post/<week>/THU/2".
      const id = { day, n, two, key: n === 2 ? day + '2' : day, path: `${week}/${day}${n === 2 ? '/2' : ''}`, plats: n === 2 ? PLATFORMS.filter(([k]) => k === 'tt') : PLATFORMS };
      if (!b && !entry && !skipped) return { ...id, empty: true };
      const slug = b ? b.slug : (entry || skipped).slug;
      const src = b ? b.body : '';
      const sched = (schedule && schedule.posts && schedule.posts[id.key]) || {};
      const pe = pend[pendKey(week, day, n)];
      const warnings = [...((entry && entry.warnings) || []), ...((n === 1 && entry && entry.reelWarnings) || [])];
      if (skipped) warnings.unshift(`Not rendered: ${skipped.reason}${skipped.missing ? ' (' + skipped.missing.join(', ') + ')' : ''}.`);
      if (b && entry && entry.slug !== b.slug) warnings.unshift('The week file changed since the last render.');
      const caption = (cb.find((x) => x.day === day && x.slug === slug) || {}).body || '';
      if (n === 2 && !captionParts(caption).tiktok) warnings.push('No TikTok caption yet.');
      if (extra) warnings.push(`${extra} more post${extra > 1 ? 's' : ''} on ${day} in the week file not shown: two a day is the max.`);
      let status = 'draft';
      if (entry && entry.slug === slug) status = 'rendered';
      const plats = id.plats.filter(([k]) => sched[k] && sched[k].time);
      if (status === 'rendered' && plats.length) status = 'scheduled';
      if (plats.length && plats.every(([k]) => sched[k].posted)) status = 'posted';
      // posted without saving a time first: count the posted marks themselves
      const up = id.plats.filter(([k]) => sched[k] && sched[k].posted);
      if (!plats.length && up.length) { status = up.length === id.plats.length ? 'posted' : 'part'; }
      const partOn = status === 'part' ? up[0][1] : '';
      if (pe) status = 'rendering';
      return {
        ...id, slug, src, entry: entry && entry.slug === slug ? entry : null, skipped, sched, pending: pe,
        type: src ? postType(src) : '', cover: src ? coverLine(src) : slug.replace(/-/g, ' '),
        voice: (vb.find((x) => x.day === day && x.slug === slug) || {}).body || '',
        caption,
        failed: !!skipped || (pe && pe.failed), warnings, status, partOn,
      };
    };
    const posts = DAYS.flatMap((day) => {
      const bs = dayBlocks(blocks, day), rendered = ((manifest && manifest.posts) || []).filter((p) => p.day === day);
      const skips = ((manifest && manifest.skipped) || []).filter((p) => p.day === day);
      if (bs.length < 2 && (bs.length || rendered.length < 2)) {   // one post (or none)
        const mine = (list) => (bs[0] && list.find((p) => p.slug === bs[0].slug)) || list[0];
        return [makePost(day, 1, false, bs[0], mine(rendered), mine(skips))];
      }
      const slugs = [...new Set((bs.length ? bs : rendered).map((x) => x.slug))], two = slugs.length > 1;
      return slugs.slice(0, 2).map((slug, i) => {
        const is = (x) => x.slug === slug;
        return makePost(day, i + 1, two, bs.find(is), rendered.find(is), skips.find(is), i ? slugs.length - 2 : 0);
      });
    });
    const w = { week, manifest, text, voiceText: voice, captionsText: captions, schedule, posts };
    cache.weeks[week] = w;
    return w;
  }
  const fileUrl = (p, f) => `${ROOT}${p.entry.folder}${f}`;
  function postFiles(p) {
    if (!p.entry) return { video: null, cover: null, slides: [] };
    const e = p.entry, slides = e.slides.map((s) => fileUrl(p, `reel-${pad(s.n)}.jpg`));
    if (p.n === 2) return { video: null, cover: slides[0], slides };   // TikTok only: no Reel, no Reel cover
    const video = e.finalVideo ? fileUrl(p, 'reel-final.mp4') : e.voicedVideo ? fileUrl(p, 'reel-voiced.mp4') : e.animatedVideo ? fileUrl(p, 'reel-animated.mp4') : fileUrl(p, 'video.mp4');
    return { video, cover: e.cover ? fileUrl(p, 'cover.jpg') : fileUrl(p, 'reel-01.jpg'), slides };
  }
  function captionParts(text) {
    const out = {}; let cur = null;
    const keys = [['instagram', /^(instagram|ig)$/i], ['pinned', /^pinned( comment)?$/i], ['tiktok', /^tik ?tok$/i]];
    (text || '').split('\n').forEach((l) => {
      const h = l.match(/^\s*#{1,3}\s*(.+?)\s*$/); const k = h && (keys.find(([, rx]) => rx.test(h[1])) || [])[0];
      if (k) { cur = k; out[k] = []; } else if (cur) out[cur].push(l);
    });
    Object.keys(out).forEach((k) => { out[k] = out[k].join('\n').trim(); });
    return out;
  }
  async function bestTimes() {
    if (cache.best === undefined) cache.best = await dataJSON('analytics/best-times.json').catch(() => null);
    return cache.best;
  }

  // ---------- router ----------
  const view = $('#view');
  const state = { week: thisMonday(), day: todayDay(), n: 1 };
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  async function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const [tab = 'week', a, b, c] = parts;
    if (/^\d{4}-\d{2}-\d{2}$/.test(a || '')) state.week = mondayOf(parseIso(a));
    if (DAYS.includes((b || '').toUpperCase())) state.day = b.toUpperCase();
    if (a) state.n = b && c === '2' ? 2 : 1;
    $$('.tabs a').forEach((x) => x.classList.toggle('on', x.dataset.tab === (tab === 'edit' ? 'post' : tab)));
    $('#back').hidden = tab !== 'edit';
    closeSheet();
    window.scrollTo(0, 0);
    try {
      if (tab === 'post') await renderPost();
      else if (tab === 'edit') await renderEdit();
      else if (tab === 'schedule') await renderSchedule();
      else if (tab === 'stats') await renderStats();
      else if (tab === 'library') await renderLibrary();
      else await renderWeek();
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="empty">Couldn't load this.<br><span class="small">${esc(e.message)}</span><br><br><button class="btn" onclick="location.reload()">Try again</button></div>`;
    }
    pollPending();
  }
  const setTitle = (t) => { $('#title').textContent = t; };
  const loading = () => { view.innerHTML = '<div class="empty"><span class="spin"></span> Loading…</div>'; };
  function weekNav(base) {
    const cur = thisMonday();
    return `<div class="weeknav">
      <a class="icon-btn" href="#/${base}/${addDays(state.week, -7)}" aria-label="Previous week">‹</a>
      <div class="center"><h2>${state.week === cur ? 'This week' : state.week === addDays(cur, 7) ? 'Next week' : state.week === addDays(cur, -7) ? 'Last week' : 'Week of ' + esc(state.week)}</h2>
      <div class="small muted">${esc(fmtWeek(state.week))}</div></div>
      <a class="icon-btn" href="#/${base}/${addDays(state.week, 7)}" aria-label="Next week">›</a></div>`;
  }
  const TYPE_LABEL = { tier: 'Tier list', countdown: 'Countdown', story: 'Story' };
  const STATUS_LABEL = { draft: 'Draft', rendering: 'Rendering…', rendered: 'Rendered', scheduled: 'Scheduled', posted: 'Posted' };

  const ORD = { 1: '1st', 2: '2nd' };
  const ordTag = (p) => (p.two ? ` <span class="ord">${ORD[p.n]}</span>` : '');
  // "1st post | 2nd post" switch, only on days with two posts
  const pairNav = (base, week, day, n) => `<div class="seg pair">${[1, 2].map((k) => `<a href="#/${base}/${week}/${day}${k === 2 ? '/2' : ''}" class="${k === n ? 'on' : ''}">${ORD[k]} post${k === 2 ? ' · TikTok' : ''}</a>`).join('')}</div>`;

  // ---------- Week tab ----------
  async function renderWeek() {
    setTitle('REP Master'); loading();
    const w = await loadWeek(state.week);
    const isCur = state.week === thisMonday();
    const cards = w.posts.map((p) => {
      const date = parseIso(addDays(state.week, DAYS.indexOf(p.day)));
      const dl = `${p.day} <span class="small muted">${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>${ordTag(p)}`;
      if (p.empty) return `<div class="day${isCur && p.day === todayDay() ? ' today' : ''}" style="opacity:.6"><div class="thumb none">—</div><div><div class="dname">${dl}</div><div class="small muted">No post planned. Use /post ${p.day} in Claude Code.</div></div><span></span></div>`;
      const f = postFiles(p);
      const thumb = f.cover ? `<div class="thumb" style="background-image:url('${esc(f.cover)}')"></div>` : '<div class="thumb none">draft</div>';
      const chips = [`<span class="chip s-${p.status}">${p.status === 'rendering' ? '<span class="spin"></span> ' : ''}${p.status === 'part' ? `Posted on ${p.partOn}` : STATUS_LABEL[p.status]}</span>`];
      if (p.type) chips.push(`<span class="chip">${TYPE_LABEL[p.type]}</span>`);
      if (p.n === 2) chips.push('<span class="chip">TikTok only</span>');
      if (p.failed) chips.push('<span class="chip fail">Render failed</span>');
      const wn = p.warnings.filter((x) => !/^Not rendered/.test(x));
      if (wn.some((x) => /No voiceover/.test(x))) chips.push('<span class="chip warn">No voice</span>');
      if (wn.some((x) => /missing from library|no image/i.test(x))) chips.push('<span class="chip warn">Image</span>');
      const other = wn.filter((x) => !/No voiceover|missing from library|no image/i.test(x)).length;
      if (other) chips.push(`<span class="chip warn">${other} warning${other > 1 ? 's' : ''}</span>`);
      return `<a class="day${isCur && p.day === todayDay() ? ' today' : ''}" href="#/post/${p.path}">${thumb}
        <div><div class="dname">${dl}</div><div class="dslug">${esc(p.cover)}</div><div class="chips">${chips.join('')}</div></div><span class="chev">›</span></a>`;
    }).join('');
    const n = w.posts.filter((p) => !p.empty).length, ready = w.posts.filter((p) => p.entry && (p.n === 2 || p.entry.finalVideo)).length;
    view.innerHTML = weekNav('week') + `<p class="small muted center" style="margin:-4px 0 12px">${n} post${n === 1 ? '' : 's'} · ${ready} ready to post${w.manifest ? '' : ' · not rendered yet'}</p>` + cards;
  }

  // ---------- Post tab ----------
  const shareCache = new Map();   // url -> Promise<File>
  function fileFor(url) {
    if (!shareCache.has(url)) {
      shareCache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then((b) => new File([b], decodeURIComponent(url.split('/').slice(-2).join('-')), { type: b.type || (url.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg') })));
    }
    return shareCache.get(url);
  }
  async function saveFiles(urls, label) {
    try {
      toast(`Preparing ${urls.length} file${urls.length > 1 ? 's' : ''}…`, 20000);
      const files = await Promise.all(urls.map(fileFor));
      if (navigator.canShare && navigator.canShare({ files })) {
        $('#toast').hidden = true;
        await navigator.share({ files, title: label });
        return;
      }
      files.forEach((f) => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); });
      toast('Downloaded');
    } catch (e) {
      if (e && e.name === 'AbortError') { $('#toast').hidden = true; return; }
      // iOS needs a tap right before share(): the files are cached now, so a second tap opens the sheet at once.
      if (e && e.name === 'NotAllowedError') toast('Files are ready: tap again to open the share sheet', 4000);
      else toast('Could not save: ' + (e.message || e), 4000);
    }
  }
  async function copy(text, what) {
    try { await navigator.clipboard.writeText(text); toast(`${what} copied`); }
    catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast(`${what} copied`); }
  }

  async function renderPost() {
    loading();
    const w = await loadWeek(state.week);
    const p = w.posts.find((x) => x.day === state.day && x.n === state.n);
    setTitle(`${DAY_NAMES[state.day]}${p && p.two ? ' ' + ORD[p.n] : ''}`);
    const pick = `<div class="daypick">${w.posts.filter((x) => x.n === 1).map((x) => `<a href="#/post/${x.path}" class="${x.day === state.day ? 'on' : ''}${x.empty ? ' off' : ''}">${x.day}</a>`).join('')}</div>` + (p && p.two ? pairNav('post', state.week, state.day, p.n) : '');
    if (!p && state.n === 2) { view.innerHTML = weekNav('post') + pick + `<div class="empty">No 2nd post on ${DAY_NAMES[state.day]}.<br><br><a class="btn" href="#/post/${state.week}/${state.day}">Open ${state.day}</a></div>`; return; }
    if (!p || p.empty) { view.innerHTML = weekNav('post') + pick + `<div class="empty">No post on ${DAY_NAMES[state.day]}.<br>Plan one with <b>/post ${state.day}</b> in Claude Code.</div>`; return; }
    const f = postFiles(p), caps = captionParts(p.caption);
    const warn = p.warnings.length ? `<ul class="warns">${p.warnings.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const rendering = p.pending ? `<div class="warns">${p.pending.failed ? `Render failed. <a href="${esc(p.pending.runUrl || '#')}" target="_blank" rel="noopener">See the run</a>` : '<span class="spin"></span> Rendering your edit… this page updates by itself when CI finishes (about 3-8 minutes).'}</div>` : '';
    const slidesHtml = `<div class="carousel" id="car">${f.slides.map((u, i) => `<img src="${esc(u)}" alt="Slide ${i + 1}" loading="lazy">`).join('')}</div>
        <div class="dots" id="dots">${f.slides.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;
    const media = p.entry && p.n === 2 ? `
      ${slidesHtml}
      <p class="small muted center">TikTok photo post · ${f.slides.length} slides</p>
      <button class="btn primary block" id="save-all" style="margin-top:14px">⤓ Save all to Photos (${f.slides.length})</button>` : p.entry ? `
      <div class="seg" id="mseg"><button data-m="reel" class="on">Reel</button><button data-m="tiktok">TikTok slides</button><button data-m="cover">Cover</button></div>
      <div id="m-reel" style="margin-top:10px"><div class="media"><video src="${esc(f.video)}" controls playsinline preload="metadata" poster="${esc(f.cover || '')}"></video></div>
        <p class="small muted center">${p.entry.finalVideo ? `reel-final.mp4 · ${p.entry.finalSeconds}s · ${p.entry.finalVoiced ? 'voiced: turn on the AI label' : 'no voiceover'}` : 'Older render: no reel-final.mp4 yet'}</p></div>
      <div id="m-tiktok" hidden style="margin-top:10px">${slidesHtml}</div>
      <div id="m-cover" hidden style="margin-top:10px"><img class="cover-img" src="${esc(f.cover)}" alt="Reel cover"><p class="small muted center">Instagram shows the middle 3:4 in your grid.</p></div>
      <div class="stack" style="margin-top:14px">
        <button class="btn primary block" id="save-all">⤓ Save all to Photos (${f.slides.length + 2})</button>
        <div class="row"><button class="btn block small" id="save-ig">Reel + cover</button><button class="btn block small" id="save-tt">TikTok slides</button></div>
      </div>` : `<div class="empty">${p.failed ? 'This post failed to render. Check the warnings below.' : 'Not rendered yet. Ship the week with /ship, or wait for CI.'}</div>`;
    const capCard = (key, label) => caps[key] ? `<div class="card"><div class="row between"><h3>${label}</h3><button class="btn small" data-copy="${key}">Copy</button></div><div class="cap">${esc(caps[key])}</div></div>` : '';
    const posted = p.plats.map(([k, n]) => `<button class="btn small block ${p.sched[k] && p.sched[k].posted ? 'dark' : ''}" data-posted="${k}">${p.sched[k] && p.sched[k].posted ? '✓ Posted on ' : 'Mark posted: '}${n}</button>`).join('');
    view.innerHTML = weekNav('post') + pick + `<div class="row between" style="margin:6px 0 10px"><div><div class="small muted">${esc(TYPE_LABEL[p.type] || '')} · ${esc(p.slug)}</div><h2 style="font-size:24px">${esc(p.cover)}</h2></div></div>`
      + rendering + media + warn
      + (p.n === 2 && caps.tiktok ? capCard('tiktok', 'TikTok caption') : p.n === 1 && p.caption ? capCard('instagram', 'Instagram caption') + capCard('pinned', 'Pinned comment') + capCard('tiktok', 'TikTok caption')
        : '<div class="card"><h3>Caption</h3><p class="muted small">No caption yet. Run /caption ' + p.day + (p.n === 2 ? ' 2' : '') + ' in Claude Code, or add one in Edit.</p></div>')
      + `<div class="card"><h3>Posted?</h3><div class="row">${posted}</div></div>
         <a class="btn block" href="#/edit/${p.path}">✎ Edit slides${p.n === 2 ? '' : ', voice'} or caption</a>`;
    // media switcher
    $$('#mseg button').forEach((b) => { b.onclick = () => { $$('#mseg button').forEach((x) => x.classList.toggle('on', x === b)); ['reel', 'tiktok', 'cover'].forEach((m) => { $('#m-' + m).hidden = m !== b.dataset.m; }); if (b.dataset.m !== 'reel') $('#m-reel video').pause(); }; });
    const car = $('#car');
    if (car) car.addEventListener('scroll', () => { const i = Math.round(car.scrollLeft / car.clientWidth); $$('#dots i').forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
    if (p.entry) {
      const all = p.n === 2 ? f.slides : [f.video, f.cover, ...f.slides];
      all.forEach((u) => fileFor(u).catch(() => {}));   // pre-load so the share sheet opens straight from the tap
      $('#save-all').onclick = () => saveFiles(all, `${p.day} ${p.slug}`);
      if (p.n === 1) $('#save-ig').onclick = () => saveFiles([f.video, f.cover], `${p.day} Reel`);
      if (p.n === 1) $('#save-tt').onclick = () => saveFiles(f.slides, `${p.day} TikTok`);
    }
    $$('[data-copy]').forEach((b) => { b.onclick = () => copy(caps[b.dataset.copy], b.closest('.card').querySelector('h3').textContent); });
    $$('[data-posted]').forEach((b) => { b.onclick = () => markPosted(w, p, b.dataset.posted); });
  }

  async function markPosted(w, p, plat) {
    if (!token()) { openSettings('Add your GitHub token to save posted marks to rep-data.'); return; }
    const s = JSON.parse(JSON.stringify(w.schedule || { week: w.week, posts: {} }));
    const e = s.posts[p.key] = s.posts[p.key] || { slug: p.slug };
    e.slug = p.slug; e[plat] = e[plat] || {};
    e[plat].posted = !e[plat].posted; e[plat].postedAt = e[plat].posted ? new Date().toISOString() : undefined;
    try { await putDataFile(`schedule/${w.week}.json`, s, `${e[plat].posted ? 'Posted' : 'Unmark'} ${w.week} ${p.key} ${plat}`); await loadWeek(w.week, true); route(); toast('Saved'); }
    catch (err) { toast(err.message, 5000); }
  }

  // ---------- Edit (light edits -> branch -> PR -> merge -> CI render) ----------
  async function renderEdit() {
    setTitle(`Edit ${state.day}`);
    const { week, day, n } = state;   // the post being edited, whatever the owner taps while it saves
    if (!token()) { view.innerHTML = '<div class="empty">Editing commits to GitHub, so it needs your token.<br><br><button class="btn primary" id="tok">Add token</button></div>'; $('#tok').onclick = () => openSettings(); return; }
    loading();
    const [txt, voice, caps] = await Promise.all([`weeks/${week}.txt`, `weeks/${week}.voice.md`, `weeks/${week}.captions.md`].map((p) => ghFile(REPO, p)));
    const onDay = txt ? dayBlocks(splitBlocks(txt.text), day) : [], b = onDay[n - 1], two = onDay.length > 1;
    if (!b) { view.innerHTML = `<div class="empty">No ${n === 2 ? '2nd ' : ''}${day} post in weeks/${week}.txt.</div>`; return; }
    if (two) setTitle(`Edit ${day} ${ORD[n]}`);
    const lines = txt.text.replace(/\r\n?/g, '\n').split('\n');
    const vb = voice && splitBlocks(voice.text).find((x) => x.day === b.day && x.slug === b.slug);
    const cb = caps && splitBlocks(caps.text).find((x) => x.day === b.day && x.slug === b.slug);
    const cp = captionParts(cb ? cb.body : '');
    // slide fields, line by line (other lines are kept untouched)
    let html = '', slide = '';
    for (let i = b.start + 1; i < b.end; i++) {
      const l = lines[i];
      const t = l.match(/^\s*\[(\w+)\]/);
      if (t || i === b.start + 1) { if (slide) html += slide + '</div>'; slide = `<div class="slide-ed">${t ? `<div class="stype">${esc(t[1])}</div>` : ''}`; if (t) continue; }
      if (/^\s*---\s*$/.test(l)) continue;
      const bl = l.match(/^(\s*)-\s+(.*)$/);
      const kv = l.match(/^(\s*)([A-Za-z]+)\s*:\s*(.*)$/);
      if (bl) slide += `<label class="f">•</label><input class="t" data-li="${i}" data-kind="bullet" data-ind="${esc(bl[1])}" value="${esc(bl[2])}">`;
      else if (kv && kv[2].toLowerCase() === 'image') slide += `<label class="f">image</label><div class="imgfield"><input class="t" data-li="${i}" data-kind="kv" data-key="${esc(kv[2])}" data-ind="${esc(kv[1])}" value="${esc(kv[3])}"><button class="btn small" data-pick="${i}">Library</button></div>`;
      else if (kv) slide += `<label class="f">${esc(kv[2])}</label>${kv[3].length > 60 ? `<textarea class="t" data-li="${i}" data-kind="kv" data-key="${esc(kv[2])}" data-ind="${esc(kv[1])}">${esc(kv[3])}</textarea>` : `<input class="t" data-li="${i}" data-kind="kv" data-key="${esc(kv[2])}" data-ind="${esc(kv[1])}" value="${esc(kv[3])}">`}`;
    }
    if (slide) html += slide + '</div>';
    const vkeys = voiceKeys(b.body);
    const vbody = vb ? vb.body : vkeys.map((k) => `${k}: `).join('\n');
    const capField = (label, id, v, h) => `<label class="f">${label}</label><textarea class="t" id="${id}"${h ? ` style="min-height:${h}px"` : ''}>${esc(v || '')}</textarea>`;
    view.innerHTML = (two ? pairNav('edit', week, day, n) : '') + `<div class="small muted">${esc(week)} · ${esc(b.slug)}</div>
      <h2 class="section">Slides</h2><p class="small muted">Empty a bullet to remove it. Blank fields are removed too. **word** = orange.</p>
      <div id="slides">${html}</div>
      <details class="card"><summary><b>Edit the whole post as text</b></summary><p class="small muted">Used instead of the fields above when you change it.</p><textarea class="t code" id="raw">${esc(b.body)}</textarea></details>
      ${n === 2 ? '' : `<h2 class="section">Voiceover</h2><p class="small muted">One line per scene: ${esc(vkeys.join(', '))}. About 3 words per second; numbers as words.</p>
      <textarea class="t" id="voice" style="min-height:${80 + vkeys.length * 24}px">${esc(vbody)}</textarea>`}
      <h2 class="section">Caption</h2>
      ${n === 2 ? '' : capField('Instagram', 'c-ig', cp.instagram, 160) + '\n      ' + capField('Pinned comment', 'c-pin', cp.pinned) + '\n      '}${capField('TikTok', 'c-tt', cp.tiktok)}
      <div class="sticky-save" style="margin-top:16px"><button class="btn primary block" id="save">Save & render</button></div>
      <p class="small muted center">Commits to a branch, opens a PR and merges it. CI then renders only this post.</p>`;
    $$('[data-pick]').forEach((btn) => { btn.onclick = () => pickImage((name) => { const inp = btn.previousElementSibling; const cur = inp.value.split(',').map((x) => x.trim()).filter(Boolean); inp.value = cur.length > 1 ? (cur.slice(0, -1).concat(name)).join(', ') : name; }); });
    const rawStart = b.body;
    $('#save').onclick = async () => {
      const btn = $('#save'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Saving…';
      try {
        // 1. week file
        let newLines = lines.slice();
        const raw = $('#raw').value;
        if (raw.trim() !== rawStart.trim()) newLines.splice(b.start + 1, b.end - b.start - 1, ...raw.replace(/\s+$/, '').split('\n'), '');
        else {
          const drop = new Set();
          $$('#slides [data-li]').forEach((inp) => {
            const i = +inp.dataset.li, v = inp.value.replace(/\n+/g, ' ').trim();
            if (!v) { drop.add(i); return; }
            newLines[i] = inp.dataset.kind === 'bullet' ? `${inp.dataset.ind}- ${v}` : `${inp.dataset.ind}${inp.dataset.key}: ${v}`;
          });
          newLines = newLines.filter((_, i) => !drop.has(i));
        }
        const files = [];
        const newTxt = newLines.join('\n');
        if (newTxt !== txt.text) files.push({ path: `weeks/${week}.txt`, text: newTxt });
        // 2. voice
        const vNew = n === 2 ? (vb ? vb.body.trim() : '') : $('#voice').value.split('\n').filter((l) => !/^\s*[A-Za-z0-9]+\s*:\s*$/.test(l)).join('\n').trim();
        if (vNew !== (vb ? vb.body.trim() : '')) files.push({ path: `weeks/${week}.voice.md`, text: setBlock(voice ? voice.text : 'Voiceover scripts for the animated Reels: one line per scene.\n', b.day, b.slug, vNew) });
        // 3. caption
        const parts = [['Instagram', '#c-ig', cp.instagram], ['Pinned comment', '#c-pin', cp.pinned], ['TikTok', '#c-tt']].map(([h, s, was]) => [h, $(s) ? $(s).value.trim() : was]);
        const cNew = parts.filter(([, v]) => v).map(([h, v]) => `## ${h}\n${v}`).join('\n\n');
        if (cNew !== (cb ? cb.body.trim() : '')) files.push({ path: `weeks/${week}.captions.md`, text: setBlock(caps ? caps.text : '', b.day, b.slug, cNew) });
        if (!files.length) { toast('Nothing changed'); btn.disabled = false; btn.textContent = 'Save & render'; return; }
        btn.innerHTML = '<span class="spin"></span> Opening PR…';
        const what = files.map((f) => f.path.split('.').slice(1).join('.') || 'slides').join(', ').replace('txt', 'slides');
        const res = await commitViaPR(files, `REP Master: edit ${week} ${b.day} ${b.slug} (${what})`,
          `Light edit from REP Master on the phone: ${files.map((f) => '`' + f.path + '`').join(', ')}.\n\nCI re-renders only the posts whose text, voice or images changed.`);
        const p = pending(); p[pendKey(week, day, n)] = { slug: b.slug, sha: res.sha, pr: res.pr, at: Date.now(), oldHash: ((cache.weeks[week] || {}).posts || []).find((x) => x.day === day && x.slug === b.slug)?.entry?.hash || null, captionOnly: files.every((f) => f.path.endsWith('.captions.md')) };
        setPending(p);
        delete cache.weeks[week];
        toast(`PR #${res.pr} merged. Rendering…`, 4000);
        go(`#/post/${week}/${day}${n === 2 ? '/2' : ''}`);
      } catch (e) {
        btn.disabled = false; btn.textContent = 'Save & render'; toast(e.message, 6000);
      }
    };
  }

  // Follow pending edits: the render run for the merge commit, then the Pages deploy of the new manifest.
  let polling = false;
  async function pollPending() {
    if (polling || !token()) return;
    polling = true;
    try {
      for (;;) {
        const p = pending(), keys = Object.keys(p).filter((k) => !p[k].failed);
        if (!keys.length) break;
        for (const k of keys) {
          const e = p[k], [week, day, nth] = k.split('|');
          if (Date.now() - e.at > 60 * 60 * 1000) { delete p[k]; continue; }   // give up after an hour
          if (!e.ciDone) {
            const runs = await gh(`repos/${REPO}/actions/runs?head_sha=${e.sha}&per_page=5`).catch(() => null);
            const run = runs && runs.workflow_runs.find((r) => r.name === 'Render weeks');
            if (run && run.status === 'completed') {
              if (run.conclusion !== 'success') { e.failed = true; e.runUrl = run.html_url; toast(`${day}${nth ? ' 2nd' : ''}: render failed`, 5000); }
              else e.ciDone = Date.now();
            }
          } else {
            const m = await getJSON(`${ROOT}output/${week}/manifest.json`).catch(() => null);
            const entry = m && (m.posts.find((x) => x.day === day && x.slug === e.slug) || (nth ? null : m.posts.find((x) => x.day === day)));
            const live = entry && (e.captionOnly ? Date.now() - e.ciDone > 90000 : entry.hash !== e.oldHash && (!!nth || entry.reelHash === entry.hash));
            if (live || Date.now() - e.ciDone > 15 * 60 * 1000) { delete p[k]; toast(`${day}${nth ? ' 2nd' : ''} is rendered and live`, 4000); delete cache.weeks[week]; setPending(p); route(); return; }
          }
        }
        setPending(p);
        await new Promise((r) => setTimeout(r, 20000));
      }
    } finally { polling = false; }
  }

  // ---------- Schedule tab ----------
  async function renderSchedule() {
    setTitle('Schedule'); loading();
    const [w, best] = await Promise.all([loadWeek(state.week), bestTimes()]);
    const defTime = (plat, day) => (best && best[plat] && best[plat][day]) || DEFAULT_TIMES[plat];
    // Two TikToks on one day: the 2nd in the evening, at least 5 hours after the 1st (its posted time, saved time or
    // suggestion). "" = no time today leaves that gap.
    const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    const pairOf = (day) => [1, 2].map((n) => w.posts.find((x) => x.day === day && x.n === n));
    function postedAt(p) {   // local time it was marked posted, when that was on the day itself
      const s = p.sched.tt || {}, d = s.posted && s.postedAt ? new Date(s.postedAt) : null;
      return d && iso(d) === addDays(state.week, DAYS.indexOf(p.day)) ? hhmm(d.getHours() * 60 + d.getMinutes()) : '';
    }
    const savedTT = (p) => (p.sched.tt || {}).time || '';
    function suggestFirst(day) {
      const best1 = mins(defTime('tt', day)), second = savedTT(pairOf(day)[1]);
      if (second) return hhmm(Math.max(0, Math.min(best1, mins(second) - MIN_GAP)));
      return hhmm(best1 >= 17 * 60 ? best1 - MIN_GAP : best1);   // an evening best time goes to the 2nd post
    }
    function suggestSecond(day, first) {
      const best1 = mins(defTime('tt', day)), t = Math.max(best1 >= 17 * 60 ? best1 : mins(DEFAULT_TIMES.tt), mins(first) + MIN_GAP);
      return t <= Math.max(LAST_TIME, best1) ? hhmm(t) : '';
    }
    const suggestTT = (p) => p.n === 1 ? suggestFirst(p.day) : suggestSecond(p.day, postedAt(pairOf(p.day)[0]) || savedTT(pairOf(p.day)[0]) || suggestFirst(p.day));
    const rows = w.posts.map((p) => {
      const date = parseIso(addDays(state.week, DAYS.indexOf(p.day)));
      const cells = PLATFORMS.map(([k]) => {
        if (p.n === 2 && k === 'ig') return `<a class="slot2" href="#/post/${p.path}">${esc(p.cover)}</a>`;
        if (p.empty) return '<div class="slot none"></div>';
        const s = p.sched[k] || {};
        return `<div class="slot${s.posted ? ' posted' : ''}"><div class="st">${s.posted ? '✓ posted' : s.time ? 'scheduled' : 'suggested'}</div>
          <input type="time" data-day="${p.key}" data-plat="${k}" value="${esc(s.time || (p.two && k === 'tt' ? suggestTT(p) : defTime(k, p.day)))}" ${s.time ? '' : 'data-suggested="1"'}></div>`;
      }).join('');
      if (p.two) return `<a class="d" href="#/post/${p.path}">${p.day}<small>${date.getDate()}</small><span class="ord">${ORD[p.n]}</span></a>${cells}${p.n === 2 ? `<div class="gap" data-gap="${p.day}" hidden></div>` : ''}`;
      return `<div class="d">${p.day}<small>${date.getDate()}</small></div>${cells}`;
    }).join('');
    view.innerHTML = weekNav('schedule') + `
      <div class="cal"><div></div><div class="h">Instagram</div><div class="h">TikTok</div>${rows}</div>
      <p class="small muted">${best ? 'Suggested times come from your analytics (best times).' : `Suggested times are placeholders (IG ${DEFAULT_TIMES.ig}, TikTok ${DEFAULT_TIMES.tt}) until analytics are connected.`} You post by hand: the reminder opens that day's post with every file ready.</p>
      <div class="stack">
        <button class="btn primary block" id="sched-save">Save schedule</button>
        <button class="btn block" id="sched-ics">📅 Add reminders to Calendar</button>
      </div>`;
    // two-post days: keep an untouched 2nd time 5 hours after the 1st, and say so when the gap is too small
    const ttInput = (key) => $(`.cal input[data-day="${key}"][data-plat="tt"]`);
    const checkGap = (day, moved) => {
      const [p1, p2] = pairOf(day), a = ttInput(p1.key), b = ttInput(p2.key), note = $(`[data-gap="${day}"]`);
      const first = postedAt(p1) || a.value;
      if (moved && b.dataset.suggested && first) b.value = suggestSecond(day, first);
      const late = first && !b.value && mins(first) + MIN_GAP > LAST_TIME;
      note.hidden = !(late || (first && b.value && mins(b.value) - mins(first) < MIN_GAP));
      note.textContent = late ? `No time left for the 2nd TikTok: the 1st ${postedAt(p1) ? 'went up' : 'is'} at ${first}.` : 'Less than 5 hours between these two TikToks.';
    };
    w.posts.filter((p) => p.n === 2).forEach((p) => {
      const a = ttInput(p.day), b = ttInput(p.key);
      a.addEventListener('input', () => checkGap(p.day, true));
      b.addEventListener('input', () => { delete b.dataset.suggested; checkGap(p.day); });
      checkGap(p.day);
    });
    const collect = () => {
      const s = JSON.parse(JSON.stringify(w.schedule || { week: w.week, posts: {} }));
      $$('.cal input[type=time]').forEach((inp) => {
        const p = w.posts.find((x) => x.key === inp.dataset.day);
        const e = s.posts[p.key] = s.posts[p.key] || {}; e.slug = p.slug;
        e[inp.dataset.plat] = { ...(e[inp.dataset.plat] || {}), time: inp.value || undefined };
      });
      return s;
    };
    $('#sched-save').onclick = async () => {
      if (!token()) { openSettings('Add your GitHub token to save the schedule to rep-data.'); return; }
      try { await putDataFile(`schedule/${w.week}.json`, collect(), `Schedule ${w.week}`); await loadWeek(w.week, true); toast('Schedule saved'); route(); }
      catch (e) { toast(e.message, 5000); }
    };
    $('#sched-ics').onclick = () => downloadIcs(w, collect());
  }
  // One calendar event per post and platform, with an alert at the time, linking to the post in REP Master.
  function downloadIcs(w, s) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const fold = (l) => l.match(/.{1,73}/g).join('\r\n ');
    const escI = (t) => String(t).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    const ev = [];
    w.posts.forEach((p) => {
      if (p.empty) return;
      const nth = p.two ? ` ${ORD[p.n]}` : '';
      p.plats.forEach(([k, name]) => {
        const t = s.posts[p.key] && s.posts[p.key][k] && s.posts[p.key][k].time;
        if (!t) return;
        const d = addDays(w.week, DAYS.indexOf(p.day)).replace(/-/g, ''), [hh, mm] = t.split(':');
        const end = `${pad((+hh + (+mm >= 45 ? 1 : 0)) % 24)}${pad((+mm + 15) % 60)}`;
        const link = `${location.origin}${location.pathname}#/post/${p.path}`;
        ev.push(['BEGIN:VEVENT', `UID:${w.week}-${p.key}-${k}@rep-master`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${hh}${mm}00`, `DTEND:${d}T${end}00`,
          `SUMMARY:${escI(`Post${nth} on ${name}: ${p.cover || p.slug}`)}`, `URL:${link}`,
          `DESCRIPTION:${escI(`Open REP Master, save the files and post. ${k === 'ig' ? 'Add a trending sound and turn on the AI label for voiced Reels.' : 'TikTok photo post: the slides.'}\n${link}`)}`,
          'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escI(`Post ${p.day}${nth} on ${name}`)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].map(fold).join('\r\n'));
      });
    });
    if (!ev.length) { toast('Set some times first'); return; }
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//REP Master//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `rep-posts-${w.week}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    toast('Open the file to add the reminders to Calendar', 4000);
  }

  // ---------- Stats tab (Phase 4: analytics from rep-data) ----------
  async function renderStats() {
    setTitle('Analytics');
    if (!window.REPStats) {
      await new Promise((res) => { const sc = document.createElement('script'); sc.src = 'stats.js'; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
    }
    if (window.REPStats) return window.REPStats.render(view, { gh, dataJSON, token, openSettings, esc, toast });
    view.innerHTML = '<div class="empty">Analytics arrive with the next update: daily Instagram and TikTok stats from your private rep-data repo.</div>';
  }

  // ---------- Library tab ----------
  async function library() {
    if (!cache.library) {
      const j = await getJSON(`${ROOT}output/library.json`);
      const byKey = new Map();
      (j ? j.files : []).forEach((f) => { const k = libKey(f.file); const cur = byKey.get(k); if (!cur || f.bytes > cur.bytes) byKey.set(k, { ...f, key: k, name: f.file.split('.')[0].trim() }); });
      cache.library = [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
    }
    return cache.library;
  }
  const FLAGS = {}; // libKey -> note shown on a library image that needs replacing
  async function renderLibrary(pickCb) {
    if (!pickCb) { setTitle('Library'); loading(); }
    const lib = await library();
    // names used in the current and next week that aren't in library/
    const weeks = await Promise.all([state.week, addDays(state.week, 7)].map((x) => loadWeek(x).catch(() => null)));
    const keys = new Set(lib.map((x) => x.key));
    const missing = new Map();
    weeks.filter(Boolean).forEach((w) => w.posts.forEach((p) => {
      if (!p.src) return;
      slidesOf(p.src).forEach((s) => s.images.forEach((n) => { if (!keys.has(libKey(n))) missing.set(n, (missing.get(n) || []).concat(`${w.week.slice(5)} ${p.day}${p.two ? ' ' + ORD[p.n] : ''}`)); }));
    }));
    const target = pickCb ? $('#sheet-body') : view;
    target.innerHTML = `<div class="search"><input class="t" id="q" type="search" placeholder="Search ${lib.length} images" autocomplete="off"></div>
      ${!pickCb && missing.size ? `<div class="warns"><b>Missing from library/</b> (posts using them won't render):<ul>${[...missing].map(([n, w]) => `<li><code>${esc(n)}</code> · ${esc(w.join(', '))}</li>`).join('')}</ul></div>` : ''}
      <div class="lib" id="lib">${lib.map((x) => `<button data-name="${esc(x.name)}" class="${FLAGS[x.key] ? 'flag' : ''}"><img loading="lazy" src="${ROOT}library/${encodeURIComponent(x.file)}" alt=""><span>${esc(x.name)}${FLAGS[x.key] ? ' ⚠︎' : ''}</span></button>`).join('')}</div>`;
    $('#q', target).oninput = (e) => { const q = e.target.value.toLowerCase().replace(/\s+/g, ''); $$('#lib button', target).forEach((b) => { b.hidden = q && !b.dataset.name.toLowerCase().replace(/\s+/g, '').includes(q); }); };
    $$('#lib button', target).forEach((b) => {
      b.onclick = () => {
        const n = b.dataset.name, f = FLAGS[libKey(n)];
        if (pickCb) { if (f) toast(f, 4000); pickCb(n); closeSheet(); return; }
        openSheet(`<h2>${esc(n)}</h2>${f ? `<div class="warns">${esc(f)}</div>` : ''}<img src="${esc(b.querySelector('img').src)}" style="width:100%;max-height:50vh;object-fit:contain;background:var(--cream-2);border-radius:14px">
          <p class="small muted">Use it with <code>image: ${esc(n)}</code></p><button class="btn block" id="cp">Copy name</button>`);
        $('#cp').onclick = () => copy(n, 'Name');
      };
    });
  }
  function pickImage(cb) { openSheet('<h2>Pick an image</h2><div id="sheet-body"><div class="empty"><span class="spin"></span></div></div>'); renderLibrary(cb); }

  // ---------- sheet / settings ----------
  function openSheet(html) { $('#sheet').innerHTML = '<div class="grab"></div>' + html; $('#sheet').hidden = false; $('#sheet-bg').hidden = false; }
  function closeSheet() { $('#sheet').hidden = true; $('#sheet-bg').hidden = true; }
  $('#sheet-bg').onclick = closeSheet;
  async function openSettings(why) {
    openSheet(`<h2>Settings</h2>${why ? `<div class="warns">${esc(why)}</div>` : ''}
      <label class="f">GitHub token</label>
      <input class="t" id="tok" type="password" autocomplete="off" placeholder="github_pat_…" value="${esc(token())}">
      <p class="small muted">Stored only on this phone (localStorage <code>rep.ghToken</code>, shared with the carousel editor). Use a fine-grained token limited to <b>Rep-carousel</b> and <b>rep-data</b> with Contents: read and write, Pull requests: read and write, Actions: read.</p>
      <div class="row"><button class="btn primary block" id="tok-save">Save</button><button class="btn block" id="tok-test">Test</button></div>
      <div id="tok-res" class="small" style="margin-top:10px"></div>
      <p class="small muted" style="margin-top:18px">Install: Safari → Share → Add to Home Screen.</p>`);
    $('#tok-save').onclick = () => { localStorage.setItem(TOKEN_KEY, $('#tok').value.trim()); cache.weeks = {}; cache.best = undefined; toast('Saved'); closeSheet(); route(); };
    $('#tok-test').onclick = async () => {
      localStorage.setItem(TOKEN_KEY, $('#tok').value.trim());
      const res = $('#tok-res'); res.innerHTML = '<span class="spin"></span>';
      const check = async (repo) => { try { const r = await gh(`repos/${repo}`); return r ? `✓ ${repo}${r.permissions && r.permissions.push ? ' (can write)' : ' (read only)'}` : `✗ ${repo}: not found or no access`; } catch (e) { return `✗ ${repo}: ${e.message}`; } };
      res.innerHTML = (await Promise.all([check(REPO), check(DATA_REPO)])).map(esc).join('<br>');
    };
  }
  $('#settings-btn').onclick = () => openSettings();
  $('#back').onclick = () => history.back();

  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pollPending(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!location.hash) history.replaceState(null, '', '#/week');
  route();
})();
