// REP Master analytics dashboard (Stats tab). Reads rep-data/analytics/summary.json (private repo, via the GitHub API)
// and draws everything as plain SVG. Loaded on demand by app.js (window.REPStats).
// Colours (validated with the dataviz palette checker on the card surface #FFFAF3, all checks pass):
// Instagram #D9660F, TikTok #257de0. Single-series bars use the Instagram orange; medians are a dashed charcoal line.
(() => {
  'use strict';
  const COL = { ig: '#D9660F', tt: '#257de0' };
  const NAME = { ig: 'Instagram', tt: 'TikTok' };
  const INK = '#3A3836', INK2 = '#6B6966', GRID = '#E2D7C6';
  const FORMATS = [['tier', 'Tier list'], ['countdown', 'Countdown'], ['story', 'Story Reel'], ['carousel', 'Carousel']];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmtN = (n) => n == null ? '–' : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.abs(n) >= 1e4 ? Math.round(n / 1e3) + 'K' : Math.abs(n) >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n * 100) / 100);
  const median = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
  const sum = (a) => a.reduce((t, x) => t + (x || 0), 0);
  const pad = (n) => String(n).padStart(2, '0');
  const isoD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const mondayOf = (s) => { const [y, m, d] = s.split('-').map(Number); const x = new Date(y, m - 1, d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return isoD(x); };
  const shortDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
  const monthName = (s) => { const [y, m] = s.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }); };
  const formatOf = (p) => (p.format === 'carousel' || p.format === 'image') ? 'carousel' : (p.type || 'story');

  let ctx, data, filt = { period: '4w', month: '', plat: 'all', format: 'all' }, growBy = 'week';

  // ---------- tooltip ----------
  let tip;
  function showTip(e, html) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'ctip'; document.body.appendChild(tip); }
    tip.innerHTML = html; tip.hidden = false;
    const r = tip.getBoundingClientRect(), x = Math.min(window.innerWidth - r.width - 8, Math.max(8, e.clientX - r.width / 2));
    tip.style.left = x + 'px'; tip.style.top = Math.max(8, e.clientY - r.height - 14) + 'px';
    clearTimeout(showTip.t); showTip.t = setTimeout(() => { tip.hidden = true; }, 3500);
  }
  document.addEventListener('scroll', () => { if (tip) tip.hidden = true; }, { passive: true });

  // ---------- filtering ----------
  function inPeriod(dateStr) {
    const today = isoD(new Date());
    if (filt.period === 'week') return dateStr >= mondayOf(today);
    if (filt.period === '4w') { const d = new Date(); d.setDate(d.getDate() - 28); return dateStr >= isoD(d); }
    if (filt.period === 'month') return dateStr.slice(0, 7) === filt.month;
    return true;
  }
  function posts() {
    return data.posts.filter((p) => inPeriod(p.localDate || p.at.slice(0, 10)))
      .filter((p) => filt.plat === 'all' || p.platform === filt.plat)
      .filter((p) => filt.format === 'all' || (filt.format === 'voiced' ? p.voiced : filt.format === 'unvoiced' ? p.voiced === false : formatOf(p) === filt.format));
  }
  const label = (p) => p.title || (p.slug || '').replace(/-/g, ' ') || (p.text || '').split('\n')[0].slice(0, 60) || p.id;

  // ---------- charts ----------
  const W = 340;
  function axisY(max, h, top, left) {
    const step = niceStep(max / 3); let g = '';
    for (let v = 0; v <= max + 1e-9; v += step) {
      const y = top + h - (v / max) * h;
      g += `<line x1="${left}" x2="${W - 4}" y1="${y}" y2="${y}" stroke="${GRID}" stroke-width="1"/><text x="${left - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="${INK2}">${fmtN(v)}</text>`;
    }
    return g;
  }
  function niceStep(x) { const p = Math.pow(10, Math.floor(Math.log10(x || 1))); const n = x / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
  function niceMax(m) { const s = niceStep(m / 3 || 1); return Math.max(s, Math.ceil(m / s) * s); }

  // bars: [{v, color, tip}], optional median line
  function barChart(items, { med, h = 170, unit = '' } = {}) {
    if (!items.length) return '<div class="empty small">No posts in this range.</div>';
    const left = 40, top = 10, ch = h - 34;
    const max = niceMax(Math.max(...items.map((x) => x.v || 0), med || 0));
    const bw = Math.max(3, Math.min(26, (W - left - 8) / items.length - 2));
    const gap = (W - left - 8 - bw * items.length) / Math.max(1, items.length);
    let svg = axisY(max, ch, top, left);
    items.forEach((it, i) => {
      const x = left + gap / 2 + i * (bw + gap), bh = ((it.v || 0) / max) * ch, y = top + ch - bh;
      const r = Math.min(4, bw / 2, bh);
      svg += bh > 0 ? `<path d="M${x},${top + ch} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${top + ch} Z" fill="${it.color}"/>` : '';
      svg += `<rect class="hit" x="${x - gap / 2}" y="${top}" width="${bw + gap}" height="${ch}" fill="transparent" data-tip="${encodeURIComponent(it.tip)}"/>`;
    });
    svg += `<line x1="${left}" x2="${W - 4}" y1="${top + ch}" y2="${top + ch}" stroke="#C9BCA8"/>`;
    if (med != null) {
      const y = top + ch - (med / max) * ch;
      svg += `<line x1="${left}" x2="${W - 4}" y1="${y}" y2="${y}" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4"/>
        <rect x="${W - 92}" y="${y - 21}" width="88" height="17" rx="5" fill="#FFFAF3" opacity=".92"/>
        <text x="${W - 8}" y="${y - 8}" text-anchor="end" font-size="11" font-weight="700" fill="${INK}">median ${fmtN(med)}${unit}</text>`;
    }
    const first = items[0].x0, last = items[items.length - 1].x0;
    if (first) svg += `<text x="${left}" y="${h - 6}" font-size="11" fill="${INK2}">${first}</text><text x="${W - 4}" y="${h - 6}" text-anchor="end" font-size="11" fill="${INK2}">${last}</text>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img">${svg}</svg>`;
  }
  // lines: {ig: [{x, y, label}], tt: [...]}
  function lineChart(series, h = 180) {
    const keys = Object.keys(series).filter((k) => series[k].length);
    if (!keys.length) return '<div class="empty small">No follower data yet. It builds up one point per day.</div>';
    const xs = [...new Set(keys.flatMap((k) => series[k].map((p) => p.x)))].sort();
    const left = 44, top = 14, ch = h - 36, right = 104;
    const all = keys.flatMap((k) => series[k].map((p) => p.y));
    let lo = Math.min(...all), hi = Math.max(...all); if (lo === hi) { lo -= 5; hi += 5; }
    const span = niceStep((hi - lo) / 3); lo = Math.floor(lo / span) * span; hi = Math.ceil(hi / span) * span;
    const X = (x) => left + (xs.length === 1 ? (W - left - right) / 2 : (xs.indexOf(x) / (xs.length - 1)) * (W - left - right));
    const Y = (y) => top + ch - ((y - lo) / (hi - lo)) * ch;
    let svg = '';
    for (let v = lo; v <= hi + 1e-9; v += span) svg += `<line x1="${left}" x2="${W - right}" y1="${Y(v)}" y2="${Y(v)}" stroke="${GRID}"/><text x="${left - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="${INK2}">${fmtN(v)}</text>`;
    keys.forEach((k) => {
      const pts = series[k];
      svg += `<polyline fill="none" stroke="${COL[k]}" stroke-width="2" stroke-linejoin="round" points="${pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ')}"/>`;
      pts.forEach((p) => { svg += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4" fill="${COL[k]}" stroke="#FFFAF3" stroke-width="2"/>`; });
      const e = pts[pts.length - 1];
      svg += `<text x="${X(e.x) + 8}" y="${Y(e.y) + 4}" font-size="11" font-weight="700" fill="${INK}">${NAME[k]}<tspan x="${X(e.x) + 8}" dy="13" font-weight="400" fill="${INK2}">${fmtN(e.y)}</tspan></text>`;
    });
    // hover columns
    xs.forEach((x, i) => {
      const w = (W - left - right) / Math.max(1, xs.length - 1);
      const t = keys.map((k) => { const p = series[k].find((q) => q.x === x); return p ? `<i style="background:${COL[k]}"></i>${NAME[k]}: <b>${fmtN(p.y)}</b>${p.d != null ? ` (${p.d >= 0 ? '+' : ''}${fmtN(p.d)})` : ''}` : ''; }).filter(Boolean).join('<br>');
      svg += `<rect class="hit" x="${X(x) - w / 2}" y="${top}" width="${w}" height="${ch}" fill="transparent" data-tip="${encodeURIComponent(`<b>${series[keys[0]].find((q) => q.x === x)?.label || x}</b><br>${t}`)}"/>`;
    });
    svg += `<text x="${left}" y="${h - 6}" font-size="11" fill="${INK2}">${series[keys[0]][0].label}</text><text x="${W - right}" y="${h - 6}" text-anchor="end" font-size="11" fill="${INK2}">${series[keys[0]][series[keys[0]].length - 1].label}</text>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img">${svg}</svg>`;
  }
  function hbars(rows, unit = '') {   // [{name, v, n}]
    const max = Math.max(...rows.map((r) => r.v || 0), 1);
    return `<div class="hb">${rows.map((r) => `<div class="hbr"><span class="hbn">${r.name}<small> · ${r.n} post${r.n === 1 ? '' : 's'}</small></span>
      <span class="hbt"><i style="width:${r.v == null ? 0 : Math.max(2, (r.v / max) * 100)}%"></i></span><b>${r.v == null ? '–' : fmtN(r.v) + unit}</b></div>`).join('')}</div>`;
  }

  // ---------- views ----------
  function followerSeries() {
    const by = {};
    (data.followers || []).filter((r) => filt.period === 'all' || filt.period === 'month' ? (filt.period === 'all' || r.date.slice(0, 7) === filt.month) : true).forEach((r) => {
      const key = growBy === 'week' ? mondayOf(r.date) : r.date.slice(0, 7);
      by[key] = { ...(by[key] || {}), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v != null)), key };   // last value in the period wins
    });
    const rows = Object.values(by).sort((a, b) => a.key.localeCompare(b.key));
    const out = {};
    ['ig', 'tt'].filter((k) => filt.plat === 'all' || filt.plat === k).forEach((k) => {
      const r = rows.filter((x) => x[k] != null);
      out[k] = r.map((x, i) => ({ x: x.key, y: x[k], d: i ? x[k] - r[i - 1][k] : null, label: growBy === 'week' ? 'Wk ' + shortDate(x.key) : monthName(x.key) }));
    });
    return out;
  }
  function kpis(ps) {
    const latest = (k) => { const r = (data.followers || []).filter((x) => x[k] != null); return r.length ? r[r.length - 1][k] : null; };
    const growth = (k) => { const r = (data.followers || []).filter((x) => x[k] != null && inPeriod(x.date)); return r.length > 1 ? r[r.length - 1][k] - r[0][k] : null; };
    const fv = ps.filter((p) => p.follows != null && p.views);
    const conv = fv.length ? sum(fv.map((p) => p.follows)) / sum(fv.map((p) => p.views)) * 1000 : null;
    const g = (k) => { const v = growth(k); return v == null ? '' : ` <small>${v >= 0 ? '+' : ''}${fmtN(v)}</small>`; };
    return `<div class="kpis">
      <div class="kpi"><b>${fmtN(latest('ig'))}${g('ig')}</b><span>Instagram followers</span></div>
      <div class="kpi"><b>${fmtN(latest('tt'))}${g('tt')}</b><span>TikTok followers</span></div>
      <div class="kpi"><b>${fmtN(median(ps.map((p) => p.views)))}</b><span>Median views per post (${ps.length})</span></div>
      <div class="kpi"><b>${conv == null ? '–' : conv.toFixed(1)}</b><span>Follows per 1,000 views${fv.length ? '' : ' (no follow data)'}</span></div></div>`;
  }
  function render() {
    const ps = posts().sort((a, b) => a.at.localeCompare(b.at));
    const months = [...new Set(data.posts.map((p) => (p.localDate || p.at).slice(0, 7)).concat((data.followers || []).map((r) => r.date.slice(0, 7))))].sort().reverse();
    if (!filt.month) filt.month = months[0] || isoD(new Date()).slice(0, 7);
    const st = data.status || {}; const src = st.sources || {};
    const issues = Object.entries(src).flatMap(([n, s]) => (s.errors || []).map((e) => `${n}: ${e}`));
    const medV = median(ps.map((p) => p.views));
    const viewBars = ps.map((p) => ({ v: p.views || 0, color: COL[p.platform], x0: shortDate(p.localDate || p.at.slice(0, 10)),
      tip: `<b>${esc(label(p))}</b><br>${NAME[p.platform]} · ${shortDate(p.localDate || p.at.slice(0, 10))}<br>Views <b>${fmtN(p.views)}</b> · likes ${fmtN(p.likes)} · shares ${fmtN(p.shares)}${p.followsPer1k != null ? `<br>Follows ${p.follows} (${p.followsPer1k} per 1K)` : ''}` }));
    const conv = ps.filter((p) => p.followsPer1k != null);
    const convBars = conv.map((p) => ({ v: p.followsPer1k, color: COL[p.platform], x0: shortDate(p.localDate || p.at.slice(0, 10)),
      tip: `<b>${esc(label(p))}</b><br>${fmtN(p.views)} views → ${p.follows} follow${p.follows === 1 ? '' : 's'}<br><b>${p.followsPer1k} per 1,000 views</b>` }));
    const ranked = ps.filter((p) => p.views != null).sort((a, b) => b.views - a.views);
    const row = (p) => `<tr><td>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(label(p))}</a>` : esc(label(p))}<br><small class="muted">${NAME[p.platform]} · ${shortDate(p.localDate || p.at.slice(0, 10))}${p.type ? ' · ' + p.type : ''}</small></td><td class="n">${fmtN(p.views)}</td><td class="n">${p.followsPer1k == null ? '–' : p.followsPer1k}</td></tr>`;
    const side = ['ig', 'tt'].map((k) => { const q = ps.filter((p) => p.platform === k); return { k, n: q.length, views: median(q.map((p) => p.views)), likes: median(q.map((p) => p.likes)), shares: median(q.map((p) => p.shares)), saves: median(q.map((p) => p.saves)), watch: median(q.map((p) => p.avgWatchSec)), conv: median(q.map((p) => p.followsPer1k)) }; });
    const fmtRows = FORMATS.map(([k, n]) => { const q = ps.filter((p) => formatOf(p) === k); return { name: n, n: q.length, v: median(q.map((p) => p.views)) }; }).filter((r) => r.n);
    const voiceRows = [['Voiced', true], ['No voice', false]].map(([n, v]) => { const q = ps.filter((p) => p.format === 'reel' && p.voiced === v); return { name: n, n: q.length, v: median(q.map((p) => p.views)) }; }).filter((r) => r.n);
    const kindRows = [['Reels', (p) => p.format === 'reel'], ['Carousels', (p) => p.format !== 'reel']].map(([n, f]) => { const q = ps.filter(f); return { name: n, n: q.length, v: median(q.map((p) => p.views)) }; }).filter((r) => r.n);
    const fmtConv = FORMATS.map(([k, n]) => { const q = ps.filter((p) => formatOf(p) === k && p.followsPer1k != null); return { name: n, n: q.length, v: median(q.map((p) => p.followsPer1k)) }; }).filter((r) => r.n);

    ctx.view.innerHTML = `
      <div class="filters">
        <div class="seg" data-f="period">${[['week', 'This week'], ['4w', '4 weeks'], ['month', 'Month'], ['all', 'All']].map(([v, n]) => `<button data-v="${v}" class="${filt.period === v ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="row" style="margin-top:8px">
          ${filt.period === 'month' ? `<select class="t" id="f-month">${months.map((m) => `<option value="${m}" ${m === filt.month ? 'selected' : ''}>${monthName(m)}</option>`).join('')}</select>` : ''}
          <select class="t" id="f-plat"><option value="all">All platforms</option><option value="ig" ${filt.plat === 'ig' ? 'selected' : ''}>Instagram</option><option value="tt" ${filt.plat === 'tt' ? 'selected' : ''}>TikTok</option></select>
          <select class="t" id="f-format"><option value="all">All formats</option>${FORMATS.map(([k, n]) => `<option value="${k}" ${filt.format === k ? 'selected' : ''}>${n}</option>`).join('')}<option value="voiced" ${filt.format === 'voiced' ? 'selected' : ''}>Voiced</option><option value="unvoiced" ${filt.format === 'unvoiced' ? 'selected' : ''}>No voice</option></select>
        </div>
      </div>
      ${kpis(ps)}
      <div class="card"><div class="row between"><h3>Follower growth</h3><div class="seg mini" id="grow">${[['week', 'Week'], ['month', 'Month']].map(([v, n]) => `<button data-v="${v}" class="${growBy === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        ${lineChart(followerSeries())}</div>
      <div class="card"><h3>Views per post</h3>${filt.plat === 'all' ? legend() : ''}${barChart(viewBars, { med: medV })}</div>
      <div class="card"><h3>Follow conversion</h3><p class="small muted">Follows per 1,000 views, per post. ${filt.plat !== 'ig' ? 'TikTok does not report follows per video, so this is Instagram only.' : ''}</p>
        ${barChart(convBars, { med: median(conv.map((p) => p.followsPer1k)), unit: '/1K' })}
        ${fmtConv.length ? '<h3 style="margin-top:10px;font-size:14px">Median follows per 1K by format</h3>' + hbars(fmtConv) : ''}</div>
      <div class="card"><h3>Top 5</h3><table class="t"><tr><th>Post</th><th class="n">Views</th><th class="n">F/1K</th></tr>${ranked.slice(0, 5).map(row).join('') || '<tr><td colspan="3" class="muted">No posts</td></tr>'}</table>
        <h3 style="margin-top:14px">Bottom 5</h3><table class="t"><tr><th>Post</th><th class="n">Views</th><th class="n">F/1K</th></tr>${ranked.length > 5 ? ranked.slice(-5).reverse().map(row).join('') : '<tr><td colspan="3" class="muted">Needs more than 5 posts</td></tr>'}</table></div>
      <div class="card"><h3>Instagram vs TikTok</h3><p class="small muted">Medians per post in this range.</p><table class="t">
        <tr><th></th><th class="n"><i class="sw" style="background:${COL.ig}"></i>Instagram</th><th class="n"><i class="sw" style="background:${COL.tt}"></i>TikTok</th></tr>
        ${[['Posts', 'n'], ['Views', 'views'], ['Likes', 'likes'], ['Shares', 'shares'], ['Saves', 'saves'], ['Avg watch (s)', 'watch'], ['Follows per 1K', 'conv']].map(([n, k]) => `<tr><td>${n}</td><td class="n">${fmtN(side[0][k])}</td><td class="n">${fmtN(side[1][k])}</td></tr>`).join('')}</table></div>
      <div class="card"><h3>What works</h3><p class="small muted">Median views per post.</p>
        ${fmtRows.length ? hbars(fmtRows) : '<p class="muted small">No posts linked to a format yet.</p>'}
        ${voiceRows.length ? '<h3 style="margin-top:10px;font-size:14px">Reels: voiced vs not</h3>' + hbars(voiceRows) : ''}
        ${kindRows.length ? '<h3 style="margin-top:10px;font-size:14px">Reel vs carousel</h3>' + hbars(kindRows) : ''}</div>
      <button class="btn block" id="csv">⤓ Export these posts (CSV)</button>
      <p class="small muted center" style="margin-top:12px">Updated ${data.updated ? new Date(data.updated).toLocaleString() : 'never'} · ${Object.entries(src).map(([n, s]) => `${n} ${s.state}`).join(' · ')}</p>
      ${issues.length ? `<details class="card"><summary><b>${issues.length} data issue${issues.length > 1 ? 's' : ''}</b></summary><ul class="small">${issues.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`;
    $$('[data-f=period] button', ctx.view).forEach((b) => { b.onclick = () => { filt.period = b.dataset.v; render(); }; });
    $$('#grow button', ctx.view).forEach((b) => { b.onclick = () => { growBy = b.dataset.v; render(); }; });
    const on = (id, k) => { const el = $(id, ctx.view); if (el) el.onchange = (e) => { filt[k] = e.target.value; render(); }; };
    on('#f-month', 'month'); on('#f-plat', 'plat'); on('#f-format', 'format');
    $$('.hit', ctx.view).forEach((r) => { r.addEventListener('pointerdown', (e) => showTip(e, decodeURIComponent(r.dataset.tip))); r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showTip(e, decodeURIComponent(r.dataset.tip)); }); });
    $('#csv', ctx.view).onclick = () => exportCsv(ps);
  }
  const legend = () => `<div class="legend"><span><i style="background:${COL.ig}"></i>Instagram</span><span><i style="background:${COL.tt}"></i>TikTok</span><span><i style="background:none;border-top:2px dashed ${INK};height:0;width:14px;border-radius:0"></i>median</span></div>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function exportCsv(ps) {
    const cols = ['platform', 'localDate', 'week', 'day', 'slug', 'type', 'format', 'voiced', 'views', 'reach', 'likes', 'comments', 'saves', 'shares', 'follows', 'followsPer1k', 'avgWatchSec', 'skipRate', 'profileVisits', 'url'];
    const q = (v) => v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    const csv = [cols.join(','), ...ps.map((p) => cols.map((c) => q(p[c])).join(','))].join('\n') + '\n';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `rep-analytics-${filt.period === 'month' ? filt.month : filt.period}-${isoD(new Date())}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  window.REPStats = {
    async render(view, c) {
      ctx = { ...c, view };
      if (!c.token()) { view.innerHTML = '<div class="empty">Analytics live in your private rep-data repo, so this needs your GitHub token.<br><br><button class="btn primary" id="tok">Add token</button></div>'; $('#tok').onclick = () => c.openSettings(); return; }
      view.innerHTML = '<div class="empty"><span class="spin"></span> Loading analytics…</div>';
      data = await c.dataJSON('analytics/summary.json');
      if (!data) {
        view.innerHTML = `<div class="empty">No analytics yet.<br><br><span class="small">The daily "Analytics" workflow in rep-data writes them once its secrets are set (see rep-data/README.md). TikTok CSV exports dropped into <code>imports/tiktok/</code> work too.</span></div>`;
        return;
      }
      render();
    },
  };
})();
