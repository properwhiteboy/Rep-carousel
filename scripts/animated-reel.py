#!/usr/bin/env python3
"""Animated 9:16 Reel for every post: tier lists, countdowns and everything else (story Reels).

    python3 scripts/animated-reel.py                 every week in weeks/
    python3 scripts/animated-reel.py 2026-12-07 ...  only these weeks

Runs after scripts/render-week.js (which rebuilds output/<week>/). For every post it writes into
output/<week>/<day>-<slug>/: reel-animated.mp4 (1080x1920, 30 fps, no audio), reel-voiced.mp4 (with a
weeks/<week>.voice.md entry), reel-final.mp4 (the voiced Reel, or the animated one without voice, sped up 1.12x:
the file to post), cover.jpg (end of the hook scene, centred in Instagram's 3:4 grid crop) and caption.md (from
weeks/<week>.captions.md), and adds them to the post in manifest.json (animatedVideo, voicedVideo, finalVideo,
cover, caption, captions, reelWarnings). Posts whose "hash" (set by render-week.js) equals their "reelHash" are
skipped; REP_FORCE=1 re-renders them all, REP_ONLY=MON,TUE limits rendering to those days.

Scenes: hook (from [cover]) -> one scene per tier, worst to best, with a C/B/A/S progress tracker ->
"the only S tier" reveal when the top tier has one item -> full tier board with the CTA.
Countdown posts (no tiers, 2+ numbered [tip] slides) get the same Reel with numbers: #3 -> #2 ->
"and number one" reveal -> numbered board.
Every other post gets a story Reel: hook -> one scene per content slide ([explainer], [tip], [reference], [rank],
[tier]: label, headline with orange accent, body or bullets one by one, REP with glow, progress bar) -> CTA scene.
[cut] and [sheet] slides are story scenes too: exercise cards or rows that get stamped DELETED / KEPT, with REP's scan / reject /
approve sounds. [cover] fit: hero = REP fills half the frame from the first frame.
Voiceover keys for story Reels: hook, s2, s3 ... (the slide's number in the post), end. "voice: off" = silent on purpose.
Everything stays inside Instagram's Reel safe zone (x 80-960, y 220-1520). Needs Pillow and ffmpeg.
"""
import json, math, os, re, subprocess, sys, urllib.parse
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, 'library')
OUT = os.path.join(ROOT, 'output')
FONTS = os.path.join(ROOT, 'fonts')
W, H, FPS = 1080, 1920, 30
CREAM = (247, 239, 227); CARD = (238, 228, 212); HL = (255, 236, 214)
CHAR = (58, 56, 54); GRAY = (107, 105, 102); OR = (232, 120, 30); LINE = (205, 196, 183)
TIER = {'F': (107, 105, 102), 'D': (138, 133, 126), 'C': (181, 175, 166), 'B': (58, 56, 54), 'A': (242, 166, 90), 'S': (232, 120, 30)}
ORDER = 'FDCBAS'
WORD = {'F': 'SKIP IT', 'D': 'WEAK', 'C': 'MEH', 'B': 'SOLID', 'A': 'GREAT', 'S': 'THE BEST'}
NUM_WORD = dict(zip('123456789', 'ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINE'.split()))
DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']


# ---------- fonts ----------
def _font_path(name):
    """fonts/*.woff2 straight into FreeType; fall back to a fontTools TTF copy if FreeType lacks WOFF2."""
    src = os.path.join(FONTS, name + '.woff2')
    try:
        ImageFont.truetype(src, 20)
        return src
    except OSError:
        from fontTools.ttLib import TTFont
        dst = os.path.join('/tmp', name + '.ttf')
        if not os.path.exists(dst):
            f = TTFont(src); f.flavor = None; f.save(dst)
        return dst

ANTON, INTER, INTERB = _font_path('anton-400'), _font_path('inter-400'), _font_path('inter-700')
INTERS = _font_path('inter-600')  # cut reasons: charcoal semibold, never small gray (hook-check 6)
_fc = {}
def F(p, s):
    s = max(8, int(s))
    if (p, s) not in _fc: _fc[(p, s)] = ImageFont.truetype(p, s)
    return _fc[(p, s)]


# ---------- library (same loose matching as the app: case, spaces, after first dot ignored; largest wins) ----------
def lib_key(name): return re.sub(r'\s+', '', name.split('.')[0]).lower()

LIBRARY = {}
if os.path.isdir(LIB):
    for f in sorted(os.listdir(LIB)):
        if re.search(r'\.(png|jpe?g|webp)$', f, re.I):
            k = lib_key(f); p = os.path.join(LIB, f)
            if k not in LIBRARY or os.path.getsize(p) > os.path.getsize(LIBRARY[k]): LIBRARY[k] = p

_ic = {}
def IMG(name):
    p = LIBRARY.get(lib_key(name)) if name else None
    if not p: return None
    if p not in _ic:
        im = Image.open(p).convert('RGBA'); bb = im.split()[3].point(lambda v: 255 if v > 20 else 0).getbbox()
        _ic[p] = im.crop(bb) if bb else im
    return _ic[p]


# ---------- week parsing (subset of the app parser: enough for cover / tiergroup / cta) ----------
def clean(t): return re.sub(r'\*\*(.+?)\*\*', r'\1', (t or '').replace(' | ', ' ')).replace(' ', ' ').strip()

def parse_post(src):
    slides = []
    for block in re.split(r'^\s*---\s*$', src, flags=re.M):
        lines = [l for l in block.split('\n') if l.strip()]
        if not lines: continue
        m = re.match(r'^\s*\[(\w+)\]', lines[0])
        if not m: continue
        s = {'type': m.group(1).lower(), 'items': []}
        for l in lines[1:]:
            if re.match(r'^\s*-\s', l): s['items'].append(re.sub(r'^\s*-\s+', '', l).strip())
            else:
                kv = re.match(r'^\s*([A-Za-z]+)\s*:\s*(.*)$', l)
                if kv: s[kv.group(1).lower()] = kv.group(2).strip()
        s['images'] = [x.strip() for x in s.get('image', '').split(',') if x.strip()]
        slides.append(s)
    return slides

def split_week(text):
    posts, cur = [], None
    for line in text.replace('\r\n', '\n').split('\n'):
        h = re.match(r'^\s*={3,}\s*([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9-]+)\s*={3,}\s*$', line)
        if h:
            cur = {'day': h.group(1).upper(), 'slug': h.group(2), 'lines': []}; posts.append(cur)
        elif cur is not None: cur['lines'].append(line)
    return [dict(p, src='\n'.join(p['lines'])) for p in posts if p['day'] in DAYS]


# ---------- drawing helpers ----------
def clamp(x): return max(0.0, min(1.0, x))
def eo(t): t = clamp(t); return 1 - (1 - t) ** 3
def back(t, s=1.7): t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s)
def prog(t, a, d): return clamp((t - a) / d)
def fit(im, w, h):
    s = min(w / im.width, h / im.height); return im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
def wrap(d, text, font, maxw):
    out, line = [], ''
    for w in text.split():
        t = (line + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw or not line: line = t
        else: out.append(line); line = w
    if line: out.append(line)
    return out
def wrap_balanced(d, text, font, maxw):
    """Same number of lines as wrap() but evenly long (like CSS text-wrap: balance / the app's wrapBalanced):
    the narrowest width that doesn't add a line, so no line ends up with a lone short word."""
    lines = wrap(d, text, font, maxw)
    if len(lines) < 2: return lines
    lo, hi = 1, int(maxw)
    while lo < hi:
        mid = (lo + hi) // 2
        if len(wrap(d, text, font, mid)) <= len(lines): hi = mid
        else: lo = mid + 1
    return wrap(d, text, font, lo)
def wrap_fit(d, text, path, size, maxw, max_lines, smin):
    """Balanced lines at the largest size (down to smin, step 4) that needs at most max_lines lines."""
    while size > smin and len(wrap(d, text, F(path, size), maxw)) > max_lines: size -= 4
    return wrap_balanced(d, text, F(path, size), maxw), size
def cbox(d, box, text, font, fill):
    x0, y0, x1, y1 = box; bb = d.textbbox((0, 0), text, font=font)
    d.text(((x0 + x1) / 2 - (bb[0] + bb[2]) / 2, (y0 + y1) / 2 - (bb[1] + bb[3]) / 2), text, font=font, fill=fill)
def tlayer(text, font, fill):
    d = ImageDraw.Draw(Image.new('RGBA', (8, 8))); bb = d.textbbox((0, 0), text, font=font)
    im = Image.new('RGBA', (bb[2] - bb[0] + 8, bb[3] - bb[1] + 8), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4 - bb[0], 4 - bb[1]), text, font=font, fill=fill); return im
def fit_font(text, path, start, maxw, smin=30):
    s = start
    while s > smin and ImageDraw.Draw(Image.new('RGBA', (8, 8))).textlength(text, font=F(path, s)) > maxw: s -= 4
    return F(path, s)
def put(base, im, cx, cy, sc=1.0, alpha=1.0):
    if im is None or sc <= 0.01 or alpha <= 0: return
    r = im if abs(sc - 1) < 1e-3 else im.resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))), Image.LANCZOS)
    if alpha < 1: r = r.copy(); r.putalpha(r.split()[3].point(lambda v: int(v * alpha)))
    base.alpha_composite(r, (int(cx - r.width / 2), int(cy - r.height / 2)))
_gc = {}
def glow(base, cx, cy, rw, rh, a):
    if a <= 0: return
    k = (cx, cy, rw, rh)
    if k not in _gc:
        g = Image.new('RGBA', (W, H), (246, 196, 150, 0))
        ImageDraw.Draw(g).ellipse((cx - rw, cy - rh, cx + rw, cy + rh), fill=(246, 196, 150, 255))
        _gc[k] = g.filter(ImageFilter.GaussianBlur(70))
    g = _gc[k]
    if a < 1: g = g.copy(); g.putalpha(g.split()[3].point(lambda v: int(v * a)))
    base.alpha_composite(g)
def pill(text, font, bg, fg=(255, 255, 255)):
    t = tlayer(text, font, fg); b = Image.new('RGBA', (t.width + 60, t.height + 30), (0, 0, 0, 0))
    ImageDraw.Draw(b).rounded_rectangle((0, 0, b.width - 1, b.height - 1), 40, fill=bg + (255,)); b.alpha_composite(t, (30, 15)); return b
def canvas(mark=True):
    c = Image.new('RGBA', (W, H), CREAM + (255,))
    if mark: wordmark(c)
    return c
def wordmark(c, y=236): ImageDraw.Draw(c).text((80, y), '@repexplains', font=F(INTER, 30), fill=GRAY)


# ---------- scenes ----------
class Reel:
    def __init__(self, cover, tiers, cta_text, numbered=False):
        # tiers: worst -> best [(letter, [(name, reason, img)])]; numbered: countdown keys '3', '2', '1' instead of tier letters
        self.cover, self.tiers, self.cta, self.numbered = cover, tiers, cta_text, numbered
        self.letters = [L for L, _ in tiers]

    def col(self, L):
        if not self.numbered: return TIER[L]
        return {'1': TIER['S'], '2': TIER['A']}.get(L, TIER['B'])

    def top(self, L): return L == ('1' if self.numbered else 'S')

    def ladder(self, c, cur, t):
        d = ImageDraw.Draw(c); s, gap = 74, 12; n = len(self.letters)
        x0 = 960 - n * s - (n - 1) * gap; y = 226; idx = self.letters.index(cur)
        for i, L in enumerate(self.letters):
            x = x0 + i * (s + gap)
            if i <= idx:
                g = int(8 * back(prog(t, 0, 0.35))) if i == idx else 0
                d.rounded_rectangle((x - g // 2, y - g // 2, x + s + g // 2, y + s + g // 2), 16, fill=self.col(L))
                cbox(d, (x, y, x + s, y + s), L, F(ANTON, 46), (255, 255, 255))
            else:
                d.rounded_rectangle((x, y, x + s, y + s), 16, outline=LINE, width=4)
                cbox(d, (x, y, x + s, y + s), L, F(ANTON, 46), LINE)

    def hook_hero(self, t, mark=True):
        """[cover] fit: hero. REP fills half the frame and everything readable is on screen in the first frame:
        the image punches in from 112%, the accent pops, then a slow zoom keeps the held frame moving."""
        c = canvas(mark); cv = self.cover; d = ImageDraw.Draw(c); y = 300
        title, accent, sub = clean(cv.get('title')).upper(), clean(cv.get('accent')).upper(), clean(cv.get('sub')).strip('()')
        tl, tsz = wrap_fit(d, title, ANTON, 100, 870, 2, 72) if title else ([], 100)
        al, asz = wrap_fit(d, accent, ANTON, 150, 870, 2, 96) if accent else ([], 150)
        for ln in tl:
            l = tlayer(ln, fit_font(ln, ANTON, tsz, 870), CHAR); put(c, l, 520, y + l.height / 2); y += l.height + 12
        p = 1.12 - 0.12 * eo(prog(t, 0, 0.35)); y += 4
        for ln in al:
            l = tlayer(ln, fit_font(ln, ANTON, asz, 870), OR); put(c, l, 520, y + l.height / 2, p); y += l.height + 14
        if sub:
            l = tlayer(sub, fit_font(sub, INTERB, 54, 860), CHAR); put(c, l, 520, y + 14 + l.height / 2); y += l.height + 24
        img = IMG(cv['images'][0]) if cv['images'] else None
        top, bottom = y + 16, 1512
        if img is not None:
            r = fit(img, 880, bottom - top); cy = (top + bottom) / 2
            glow(c, 520, int(cy), 430, int((bottom - top) / 2), 1)
            z = min(1.0, 880 / (r.width * 1.05), (bottom - top) / (r.height * 1.05))   # room for the zoom inside the safe zone
            put(c, r, 520, cy, z * (1.05 - 0.05 * eo(prog(t, 0, 0.3)) + 0.05 * clamp((t - 0.3) / 3)))
        return c

    def sfx(self, need=None): return []   # [(seconds from the start, 'scan' | 'reject' | 'approve')]

    def hook(self, t, mark=True):
        if self.cover.get('fit', '').strip().lower() == 'hero': return self.hook_hero(t, mark)
        c = canvas(mark); cv = self.cover
        title, accent, sub = clean(cv.get('title')), clean(cv.get('accent')), clean(cv.get('sub'))
        img = IMG(cv['images'][0]) if cv['images'] else None
        y = 330
        d = ImageDraw.Draw(c)
        tl, tsz = wrap_fit(d, title.upper(), ANTON, 100, 860, 2, 72) if title else ([], 100)
        for ln in tl:
            l = tlayer(ln, fit_font(ln, ANTON, tsz, 860), CHAR)
            p = back(prog(t, 0, 0.3)); put(c, l, 520, y + l.height / 2, (0.6 + 0.4 * p) if p > 0 else 0, clamp(p * 1.5)); y += l.height + 14
        y += 4; lines, asz = wrap_fit(d, accent.upper(), ANTON, 170, 860, 3, 110) if accent else ([], 170)
        for k, ln in enumerate(lines):
            f = fit_font(ln, ANTON, asz, 860); l = tlayer(ln, f, OR)
            p = back(prog(t, 0.3 + k * 0.15, 0.3), 2.4); sh = int(8 * math.sin(t * 90)) if 0.45 < t < 0.75 else 0
            put(c, l, 520 + sh, y + l.height / 2, (1.6 - 0.6 * p) if p > 0 else 0, clamp(p * 2)); y += l.height + 14
        top = y + 30; bottom = 1420 if sub else 1500
        pr = eo(prog(t, 0.15, 0.6))
        if img is not None and bottom - top > 200:
            r = fit(img, 700, bottom - top); cy = top + (bottom - top) / 2
            glow(c, 520, int(cy), int(r.width * 0.62) + 40, int(r.height * 0.55) + 40, pr)
            put(c, r, 520, cy + 260 * (1 - pr), 1.0 + 0.05 * clamp((t - 0.75) / 5), pr)
        if sub:
            pp = eo(prog(t, 1.0, 0.35)); put(c, pill(sub, fit_font(sub, INTERB, 42, 760), CHAR), 520, 1470 + 40 * (1 - pp), 1.0, pp)
        return c

    def tier(self, t, L, items):
        c = canvas(); self.ladder(c, L, t); bx, by, bs = 80, 360, 190
        p = back(prog(t, 0, 0.4))
        if p > 0:
            b = Image.new('RGBA', (bs, bs), (0, 0, 0, 0)); bd = ImageDraw.Draw(b)
            bd.rounded_rectangle((0, 0, bs - 1, bs - 1), 34, fill=self.col(L) + (255,)); cbox(bd, (0, 0, bs, bs), L, F(ANTON, 130), (255, 255, 255))
            put(c, b, bx + bs / 2, by + bs / 2, p)
        pt = eo(prog(t, 0.12, 0.4))
        if pt > 0:
            xx = bx + bs + 36 - 40 * (1 - pt)
            if self.numbered:
                tl = tlayer('NUMBER ' + NUM_WORD.get(L, L), fit_font('NUMBER ' + NUM_WORD.get(L, L), ANTON, 120, 960 - xx), CHAR); put(c, tl, xx + tl.width / 2, by + bs / 2, 1.0, pt)
            else:
                tl = tlayer(L + ' TIER', F(ANTON, 120), CHAR); sw = tlayer(WORD[L], F(INTERB, 36), OR if L in 'AS' else GRAY)
                ty = by + (bs - (tl.height + 10 + sw.height)) / 2
                put(c, tl, xx + tl.width / 2, ty + tl.height / 2, 1.0, pt); put(c, sw, xx + sw.width / 2, ty + tl.height + 10 + sw.height / 2, 1.0, pt)
        n = len(items); top, bottom, gap = 620, 1500, 28; ch = int((bottom - top - gap * (n - 1)) / n)
        for i, (name, reason, img) in enumerate(items):
            pc = eo(prog(t, 0.45 + i * 0.32, 0.45))
            if pc <= 0: continue
            card = self.card(L, name, reason, img, ch, n)
            if pc < 1: card = card.copy(); card.putalpha(card.split()[3].point(lambda v: int(v * pc)))
            c.alpha_composite(card, (80 + int((1 - pc) * 700), top + i * (ch + gap)))
        return c

    _cards = {}
    def card(self, L, name, reason, img, ch, n):
        k = (L, name, reason, ch)
        if k in self._cards: return self._cards[k]
        cw = 880; card = Image.new('RGBA', (cw, ch), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
        cd.rounded_rectangle((0, 0, cw - 1, ch - 1), 36, fill=(HL if self.top(L) else CARD) + (255,))
        cd.rounded_rectangle((20, 28, 30, ch - 28), 5, fill=self.col(L) + (255,))
        im = IMG(img); ih = ch - 40; iw = min(ih, 380) if n > 1 else 430
        if im is not None:
            r = fit(im, iw, ih); card.alpha_composite(r, (40 + (iw - r.width) // 2, (ch - r.height) // 2)); tx = 40 + iw + 36
        else: tx = 60
        maxw = cw - tx - 36; nsz, rsz = (70, 38) if n < 3 else (60, 34)
        while True:   # shrink until the name + reason block fits the card
            nf, rf = F(ANTON, nsz), F(INTER, rsz)
            nl, rl = wrap(cd, name.upper(), nf, maxw), (wrap(cd, reason, rf, maxw) if reason else [])
            nb, rb = cd.textbbox((0, 0), 'HG', font=nf), cd.textbbox((0, 0), 'Hg', font=rf)
            nlh, rlh = nb[3] - nb[1] + 12, rb[3] - rb[1] + 12
            th = len(nl) * nlh - 12 + ((18 + len(rl) * rlh - 12) if rl else 0)
            if th <= ch - 40 or nsz <= 36: break
            nsz -= 4; rsz = max(26, rsz - 2)
        ty = (ch - th) / 2
        for l in nl: cd.text((tx, ty - nb[1]), l, font=nf, fill=CHAR); ty += nlh
        ty += 6
        for l in rl: cd.text((tx, ty - rb[1]), l, font=rf, fill=GRAY); ty += rlh
        self._cards[k] = card; return card

    def only(self, t, L, item):
        c = canvas(); self.ladder(c, L, t); name, reason, img = item
        head, badge = ('AND NUMBER', 'ONE') if self.numbered and L == '1' else ('NUMBER', L) if self.numbered else ('THE ONLY', L + ' TIER')
        put(c, tlayer(head, F(ANTON, 110), CHAR), 520, 420, 1.0, eo(prog(t, 0, 0.35)))
        b = Image.new('RGBA', (420, 200), (0, 0, 0, 0)); bd = ImageDraw.Draw(b)
        bd.rounded_rectangle((0, 0, 419, 199), 40, fill=self.col(L) + (255,)); cbox(bd, (0, 0, 420, 200), badge, F(ANTON, 120), (255, 255, 255))
        pb = back(prog(t, 0.25, 0.45), 2.2); put(c, b, 520, 600, pb if pb > 0 else 0)
        pr = eo(prog(t, 0.7, 0.6)); im = IMG(img)
        if im is not None:
            r = fit(im, 620, 540); glow(c, 520, 1040, 400, 330, pr); put(c, r, 520, 1030, (0.75 + 0.25 * pr) * (1 + 0.05 * clamp((t - 1.3) / 5)), pr)
        pn = eo(prog(t, 1.1, 0.4))
        if pn > 0:
            nl = tlayer(name.upper(), fit_font(name.upper(), ANTON, 80, 860), CHAR); put(c, nl, 520, 1370 + 30 * (1 - pn), 1.0, pn)
        if reason:
            ps = back(prog(t, 1.5, 0.4)); rl = tlayer(reason, fit_font(reason, INTERB, 36, 860), OR); put(c, rl, 520, 1460, 1.0, clamp(ps))
        return c

    def board(self, t):
        c = canvas(); rows = list(reversed(self.tiers))[:5]
        put(c, tlayer('SAVE THIS FOR LATER', F(ANTON, 96), CHAR), 520, 335, 1.0, eo(prog(t, 0, 0.35)))
        gap = 16; rh = min(232, int((1400 - 410 - gap * (len(rows) - 1)) / len(rows)))
        for i, (L, its) in enumerate(rows):
            pr = back(prog(t, 0.15 + i * 0.12, 0.4))
            if pr <= 0: continue
            row = Image.new('RGBA', (880, rh), (0, 0, 0, 0)); rd = ImageDraw.Draw(row)
            rd.rounded_rectangle((0, 0, 879, rh - 1), 30, fill=(HL if self.top(L) else CARD) + (255,))
            rd.rounded_rectangle((0, 0, 120, rh - 1), 30, fill=self.col(L) + (255,)); rd.rectangle((90, 0, 120, rh - 1), fill=self.col(L) + (255,))
            cbox(rd, (0, 0, 120, rh), L, F(ANTON, int(rh * 0.47)), (255, 255, 255))
            its = its[:4]; cw = (880 - 140) / len(its)
            for k, (nm, _, im) in enumerate(its):
                cx = 140 + k * cw + cw / 2; pic = IMG(im)
                if pic is not None:
                    p2 = fit(pic, cw - 40, rh - 78); row.alpha_composite(p2, (int(cx - p2.width / 2), int(16 + (rh - 78 - p2.height) / 2)))
                lab = nm if rd.textlength(nm, font=F(INTERB, 28)) <= cw - 16 else nm.split(':')[0]
                cbox(rd, (cx - cw / 2, rh - 56, cx + cw / 2, rh - 16), lab, fit_font(lab, INTERB, 28, cw - 16, 18), CHAR)
            put(c, row, 520, 410 + i * (rh + gap) + rh / 2, 0.85 + 0.15 * clamp(pr), clamp(pr * 1.4))
        if self.cta:
            pc = eo(prog(t, 1.4, 0.4)); put(c, pill(self.cta, fit_font(self.cta, INTERB, 36, 780), OR), 520, 1478, 1.0, pc)
        return c

    def scenes(self, need=None):
        """[(key, seconds, frame_fn)]. need: {key: seconds of voice} stretches a scene to fit its line (+0.45 s)."""
        sc = [('hook', 2.2, self.hook)]
        for i, (L, items) in enumerate(self.tiers):
            if i == len(self.tiers) - 1 and len(items) == 1: sc.append((L, 3.0, lambda t, L=L, it=items[0]: self.only(t, L, it)))
            else: sc.append((L, round(1.6 + 0.4 * len(items), 1), lambda t, L=L, it=items: self.tier(t, L, it)))
        sc.append(('end', 3.3, self.board))
        need = need or {}
        return [(k, round(max(d, need[k] + 0.45) if k in need else d, 2), fn) for k, d, fn in sc]


# ---------- story Reels: every other post (no tiers, no countdown) ----------
STORY_TYPES = ('explainer', 'tip', 'reference', 'rank', 'tier', 'cut', 'sheet')

def rich_tokens(text):
    """'Same **10 reps**, then 7' -> words as [(text, is_orange)] runs; punctuation after a bold run stays on its word."""
    out, glue = [], False
    for k, part in enumerate(re.split(r'\*\*(.+?)\*\*', (text or '').replace(' | ', ' ').replace(' ', ' '))):
        o = k % 2 == 1
        for j, w in enumerate(part.split()):
            if j == 0 and glue and out and not part[:1].isspace(): out[-1] = out[-1] + [(w, o)]
            else: out.append([(w, o)])
        glue = bool(part) and not part[-1:].isspace()
    merged = []   # a number keeps the next word on its line, like the slides (NUMBER_TOKEN)
    for w in out:
        if merged and re.match(r'^[\d][\d\-.,%:+x]*$', word_text(merged[-1])): merged[-1] = merged[-1] + [(' ', False)] + w
        else: merged.append(w)
    return merged

def rich_upper(toks): return [[(t.upper(), o) for t, o in w] for w in toks]

def word_text(w): return ''.join(x for x, _ in w)

def rich_wrap(toks, font, maxw):
    d = ImageDraw.Draw(Image.new('RGBA', (8, 8))); lines, cur = [], []
    for tk in toks:
        t = ' '.join(word_text(w) for w in cur + [tk])
        if cur and d.textlength(t, font=font) > maxw: lines.append(cur); cur = [tk]
        else: cur.append(tk)
    if cur: lines.append(cur)
    return lines

def rich_wrap_balanced(toks, font, maxw):
    """rich_wrap with the same number of lines but evenly long (like wrap_balanced), so no lone last word."""
    lines = rich_wrap(toks, font, maxw)
    if len(lines) < 2: return lines
    lo, hi = 1, int(maxw)
    while lo < hi:
        mid = (lo + hi) // 2
        if len(rich_wrap(toks, font, mid)) <= len(lines): hi = mid
        else: lo = mid + 1
    return rich_wrap(toks, font, lo)

def rich_layer(line, font, base=CHAR, accent=OR):
    d = ImageDraw.Draw(Image.new('RGBA', (8, 8))); full = ' '.join(word_text(w) for w in line)
    bb = d.textbbox((0, 0), full, font=font); im = Image.new('RGBA', (bb[2] - bb[0] + 8, bb[3] - bb[1] + 8), (0, 0, 0, 0))
    di = ImageDraw.Draw(im); x = 4 - bb[0]; runs = []
    for i, w in enumerate(line): runs += w + ([(' ', False)] if i < len(line) - 1 else [])
    for t, o in runs:
        di.text((x, 4 - bb[1]), t, font=font, fill=accent if o else base); x += d.textlength(t, font=font)
    return im


_sc = {}
def stamp_layer(text, size, col, angle=8):
    """Tilted rubber-stamp box with an inner outline (same look as the slides' stamp())."""
    k = (text, size, col, angle)
    if k not in _sc:
        t = tlayer(text, F(ANTON, size), CREAM); w, h = int(t.width + size * 0.7), int(size * 1.5)
        b = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(b); m = int(size * 0.28)
        d.rounded_rectangle((0, 0, 2 * w - 1, 2 * h - 1), int(size * 0.4), fill=col + (255,))
        d.rounded_rectangle((m, m, 2 * w - 1 - m, 2 * h - 1 - m), int(size * 0.24), outline=CREAM + (255,), width=max(5, int(size * 0.12)))
        b = b.resize((w, h), Image.LANCZOS); b.alpha_composite(t, ((w - t.width) // 2, (h - t.height) // 2))
        _sc[k] = b.rotate(angle, Image.BICUBIC, expand=True)
    return _sc[k]


class StoryReel(Reel):
    """Hook -> one animated scene per content slide (label, headline, body or bullets, REP with glow) -> CTA.
    Scene keys for the voiceover: 'hook', 's2', 's3', ... (the slide's number in the post), 'end'."""
    def __init__(self, cover, points, cta):
        Reel.__init__(self, cover, [], cta.get('text', ''))
        self.points, self.cta_slide = points, cta   # points: [(key, slide)]

    def dots(self, c, idx):
        d = ImageDraw.Draw(c); n = len(self.points); w, gap = 46, 10; x0 = 960 - n * w - (n - 1) * gap
        for i in range(n):
            x = x0 + i * (w + gap)
            d.rounded_rectangle((x, 246, x + w, 258), 6, fill=OR if i <= idx else LINE)

    def text_block(self, c, t, y, s, maxy):
        """label + headline (+ number) at y; returns the y below them."""
        label = clean(s.get('label', '')).upper()
        if label:
            pl = eo(prog(t, 0, 0.3)); put(c, tlayer(label, F(INTERB, 34), OR), 520, y + 20, 1.0, pl); y += 62
        head = s.get('headline') or s.get('name') or s.get('verdict') or ''
        if s['type'] == 'tip' and s.get('number', '').strip(): head = '#' + s['number'].strip() + ' ' + head
        if s['type'] == 'rank' and s.get('number', '').strip(): head = '#' + s['number'].strip() + ' ' + head
        if s['type'] == 'tier' and s.get('letter'): head = s['letter'].strip().upper()[:1] + ' TIER: ' + head
        toks = rich_tokens(head)
        if not any(o for w in toks for _, o in w) and len(toks) > 2: toks = toks[:-1] + [[(x, True) for x, _ in toks[-1]]]   # last word orange when none is marked
        size = 120
        while size > 64:
            lines = rich_wrap(rich_upper(toks), F(ANTON, size), 880)
            if len(lines) <= 3: break
            size -= 8
        for k, ln in enumerate(lines):
            l = rich_layer(ln, F(ANTON, size)); p = back(prog(t, 0.08 + k * 0.12, 0.35))
            put(c, l, 520, y + l.height / 2, (0.7 + 0.3 * p) if p > 0 else 0, clamp(p * 1.6)); y += l.height + 10
        return y + 26

    @staticmethod
    def head_lines(text, size):
        """Wrapped headline lines; " | " is a real break, and a headline that needs 2 lines breaks before its orange
        run when both halves fit, so no line ends up with one stranded word."""
        f = F(ANTON, size)
        if ' | ' in text: return [l for part in text.split(' | ') for l in rich_wrap_balanced(rich_upper(rich_tokens(part)), f, 880)]
        lines = rich_wrap_balanced(rich_upper(rich_tokens(text)), f, 880); m = re.match(r'^(.+?)\s+(\*\*.+)$', text)
        if len(lines) == 2 and m:
            two = [rich_wrap(rich_upper(rich_tokens(x)), f, 880) for x in m.groups()]
            if all(len(x) == 1 for x in two): return two[0] + two[1]
        return lines

    def head_at(self, c, t, y, text, size, lines_max):
        while True:
            lines = self.head_lines(text, size)
            if len(lines) <= lines_max or size <= 60: break
            size -= 6
        for k, ln in enumerate(lines):
            l = rich_layer(ln, F(ANTON, size)); p = eo(prog(t, k * 0.08, 0.25))
            if p > 0: put(c, l, 80 + l.width / 2 - 40 * (1 - p), y + l.height / 2, 1.0, p)
            y += l.height + 12
        return y

    @staticmethod
    def stamp_at(n, dur):
        """Second each stamp lands: cards slide in together, then one verdict after the other."""
        return [0.75 + i * max(0.7, (dur - 1.5) / max(1, n)) for i in range(n)]

    def cut_scene(self, t, idx, s, dur):
        """[cut]: headline, 1-2 exercise cards, then a DELETED / KEPT stamp slams onto each one."""
        c = canvas(); self.dots(c, idx); kept = s.get('verdict', '').strip().lower() == 'kept'
        y = self.head_at(c, t, 300, s.get('headline', ''), 112, 2) + 22
        items = s['items'][:2]; n = max(1, len(items)); gap = 26; ch = int((1505 - y - gap * (n - 1)) / n); at = self.stamp_at(n, dur)
        if len(items) == 1: return self.cut_one(c, t, s, items[0], y, ch, at[0], kept)
        for i, it in enumerate(items):
            name, _, reason = it.partition(':'); p = eo(prog(t, 0.1 + i * 0.12, 0.35))
            if p <= 0: continue
            hit = t >= at[i]; shake = int(9 * math.sin(t * 95) * (1 - prog(t, at[i], 0.25))) if hit else 0
            card = Image.new('RGBA', (880, ch), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
            cd.rounded_rectangle((0, 0, 879, ch - 1), 36, fill=(HL if kept else CARD) + (255,))
            im = IMG(s['images'][i]) if i < len(s['images']) else None
            if im is not None:
                r = fit(im, 400, ch - 40)
                put(card, r, 225, ch / 2, 1.0 if kept else 0.96 + 0.04 * (1 - prog(t, at[i], 0.2)), 0.55 if hit and not kept else 1.0)
            nf_s, rf_s = 78, 42
            while True:
                nl, rl = wrap(cd, clean(name).upper(), F(ANTON, nf_s), 410), wrap(cd, clean(reason), F(INTERS, rf_s), 410)
                th = len(nl) * nf_s * 1.16 + (12 + len(rl) * rf_s * 1.26 if rl else 0)
                if (th <= ch - 36 and all(cd.textlength(x, font=F(ANTON, nf_s)) <= 410 for x in nl)) or nf_s <= 44: break
                nf_s -= 4; rf_s = max(34, rf_s - 1)
            ty = (ch - th) / 2
            for x in nl: cd.text((452, ty - nf_s * 0.12), x, font=F(ANTON, nf_s), fill=CHAR); ty += nf_s * 1.16
            ty += 12
            for x in rl: cd.text((452, ty), x, font=F(INTERS, rf_s), fill=CHAR); ty += rf_s * 1.26
            if p < 1: card.putalpha(card.split()[3].point(lambda v: int(v * p)))
            cy = y + i * (ch + gap); c.alpha_composite(card, (max(0, 80 + int((1 - p) * 500) + shake), int(cy)))
            if hit:
                q = eo(prog(t, at[i], 0.16)); st = stamp_layer('KEPT' if kept else 'DELETED', 80, OR if kept else CHAR)
                put(c, st, 305 + shake, cy + ch * 0.72, 1.7 - 0.7 * q, clamp(q * 2))
        return c

    def cut_one(self, c, t, s, it, y, ch, at, kept):
        """[cut] with one item: name and reason across the top of the card, REP fills the rest, the stamp lands on him."""
        name, _, reason = it.partition(':'); p = eo(prog(t, 0.1, 0.35))
        if p <= 0: return c
        hit = t >= at; shake = int(9 * math.sin(t * 95) * (1 - prog(t, at, 0.25))) if hit else 0
        card = Image.new('RGBA', (880, ch), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
        cd.rounded_rectangle((0, 0, 879, ch - 1), 36, fill=(HL if kept else CARD) + (255,))
        nf_s = 80
        while nf_s > 52 and len(wrap(cd, clean(name).upper(), F(ANTON, nf_s), 800)) > 2: nf_s -= 4
        ty = 36
        for x in wrap(cd, clean(name).upper(), F(ANTON, nf_s), 800)[:2]: cd.text((40, ty - nf_s * 0.12), x, font=F(ANTON, nf_s), fill=CHAR); ty += nf_s * 1.16
        if reason.strip():
            ty += 8
            for x in wrap(cd, clean(reason), F(INTERS, 40), 800)[:2]: cd.text((40, ty), x, font=F(INTERS, 40), fill=CHAR); ty += 40 * 1.26
        im = IMG(s['images'][0]) if s['images'] else None; top = ty + 20; bh = ch - 36 - top; sy = top + bh * 0.6
        if im is not None and bh > 80:
            r = fit(im, 800, int(bh)); sy = top + (bh - r.height) / 2 + r.height * 0.6
            put(card, r, 440, top + bh / 2, 1.0 if kept else 0.96 + 0.04 * (1 - prog(t, at, 0.2)), 0.55 if hit and not kept else 1.0)
        if p < 1: card.putalpha(card.split()[3].point(lambda v: int(v * p)))
        c.alpha_composite(card, (max(0, 80 + int((1 - p) * 500) + shake), int(y)))
        if hit:
            q = eo(prog(t, at, 0.16)); st = stamp_layer('KEPT' if kept else 'DELETED', 104, OR if kept else CHAR)
            put(c, st, 520 + shake, y + sy, 1.7 - 0.7 * q, clamp(q * 2))
        return c

    def sheet_scene(self, t, idx, s, dur):
        """[sheet]: the whole workout (or an audit with DELETED / KEPT rows) on one screen, row by row."""
        c = canvas(); self.dots(c, idx); y = 300
        if s.get('label'):
            l = tlayer(clean(s['label']).upper(), F(INTERB, 40), OR); put(c, l, 80 + l.width / 2, y + 16); y += 56
        y = self.head_at(c, t, y, s.get('headline', ''), 124, 2) + 24
        items = s['items'][:8]; n = max(1, len(items)); im = IMG(s['images'][0]) if s['images'] else None
        ask = self.head_lines(s['ask'], 76) if s.get('ask') else []
        ah = 40 + sum(rich_layer(l, F(ANTON, 76)).height + 12 for l in ask) if ask else 0
        rh = min(130, (1505 - y - ah - (330 if im is not None else 0)) / n)
        for i, it in enumerate(items):
            name, _, val = it.partition(':'); name, val = clean(name), clean(val).upper(); ry = y + i * rh; st = val in ('DELETED', 'KEPT')
            p = eo(prog(t, 0.1 + i * 0.1, 0.3)); land = self.row_at(i, n, dur) if st else 0.2 + i * 0.1
            if p <= 0: continue
            row = Image.new('RGBA', (880, int(rh)), (0, 0, 0, 0)); rd = ImageDraw.Draw(row)
            if i % 2 == 0: rd.rounded_rectangle((0, 0, 879, int(rh) - 1), 18, fill=CARD + (255,))
            vl = stamp_layer(val, int(rh * 0.4), OR if val == 'KEPT' else CHAR, 2) if st else tlayer(val, F(ANTON, min(66, rh * 0.6)), OR) if val else None
            vw = vl.width + 30 if vl else 0; nm = tlayer(name, fit_font(name, INTERB, 50, 820 - vw), GRAY if val == 'DELETED' and t >= land else CHAR)
            put(row, nm, 26 + nm.width / 2, rh / 2)
            if vl is not None and t >= land:
                q = eo(prog(t, land, 0.15)); put(row, vl, 880 - 22 - vl.width / 2, rh / 2, (1.5 - 0.5 * q) if st else 1.0, clamp(q * 2) if st else 1.0)
            put(c, row, 520 - 50 * (1 - p), ry + rh / 2, 1.0, p)
        if ask:
            ay = y + n * rh + 40; a0 = 0.2 + n * 0.1 + 0.3
            for k, ln in enumerate(ask):
                l = rich_layer(ln, F(ANTON, 76)); p = eo(prog(t, a0 + k * 0.08, 0.3))
                if p > 0: put(c, l, 80 + l.width / 2 - 40 * (1 - p), ay + l.height / 2, 1.0, p)
                ay += l.height + 12
            y += ah
        if im is not None:
            top = y + n * rh + 24; r = fit(im, 700, 1505 - top); glow(c, 520, int((top + 1505) / 2), 380, int((1505 - top) / 2), 1)
            put(c, r, 520, (top + 1505) / 2, 0.95 + 0.05 * clamp(t / 4))
        return c

    @staticmethod
    def row_at(i, n, dur): return 0.6 + i * max(0.28, (dur - 1.3) / max(1, n))

    def sfx(self, need=None):
        out, at, pts = [], 0.0, dict(self.points)
        for k, dur, _ in self.scenes(need):
            s = pts.get(k)
            if k == 'hook' and any(p['type'] in ('cut', 'sheet') for p in pts.values()): out.append((at + 0.05, 'scan'))
            if s and s['type'] == 'cut':
                v = 'approve' if s.get('verdict', '').strip().lower() == 'kept' else 'reject'
                out += [(at + x, v) for x in self.stamp_at(max(1, len(s['items'][:2])), dur)]
            if s and s['type'] == 'sheet':
                items = s['items'][:8]
                for i, it in enumerate(items):
                    v = clean(it.partition(':')[2]).upper()
                    if v in ('DELETED', 'KEPT'): out.append((at + self.row_at(i, len(items), dur), 'approve' if v == 'KEPT' else 'reject'))
            at += int(round(dur * FPS)) / FPS
        return out

    def point(self, t, idx, s, dur):
        if s['type'] == 'cut': return self.cut_scene(t, idx, s, dur)
        if s['type'] == 'sheet': return self.sheet_scene(t, idx, s, dur)
        base = canvas(); self.dots(base, idx); c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
        y = self.text_block(c, t, 310, s, 1500)
        body = clean(s.get('body') or s.get('reason') or s.get('breakdown') or '')
        items = [clean(x) for x in s['items']][:5] if s['type'] in ('tip', 'reference') else []
        start = 0.45
        if items:
            bf = F(INTER, 44) if len(items) <= 4 else F(INTER, 40)
            for k, it in enumerate(items):
                ls = wrap(d, it, bf, 780)[:2]; pi = eo(prog(t, start + k * min(0.55, (dur - 1.4) / max(1, len(items))), 0.35))
                if pi > 0:
                    lay = Image.new('RGBA', (880, len(ls) * 56 + 8), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
                    ld.ellipse((6, 20, 26, 40), fill=OR + (255,))
                    for j, l in enumerate(ls): ld.text((52, 4 + j * 56), l, font=bf, fill=CHAR)
                    put(c, lay, 520 - 60 * (1 - pi), y + lay.height / 2, 1.0, pi)
                y += len(ls) * 56 + 22
        elif body:
            bf = F(INTER, 42); ls = wrap(d, body, bf, 860)[:6]; pb = eo(prog(t, start, 0.4))
            for l in ls:
                put(c, tlayer(l, bf, GRAY), 520, y + 28 + 30 * (1 - pb), 1.0, pb); y += 56
            y += 10
        img = IMG(s['images'][0]) if s['images'] else None
        top, bottom = y + 30, 1500
        if img is not None and bottom - top >= 220:
            pr = eo(prog(t, 0.3, 0.55)); r = fit(img, 760, bottom - top); cy = top + (bottom - top) / 2
            glow(base, 520, int(cy), int(r.width * 0.6) + 40, int(r.height * 0.55) + 40, pr)
            put(base, r, 520, cy + 120 * (1 - pr), (0.85 + 0.15 * pr) * (1 + 0.05 * clamp((t - 0.85) / 5)), pr)
        base.alpha_composite(c); return base

    def end(self, t):
        base = canvas(); c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); s = self.cta_slide
        y = 360; toks = rich_tokens(s.get('headline', '')); hs = 116
        while True:  # shrink a long headline (a 10/10 ask) until it fits 3 lines; 116 px when it already does
            lines = self.head_lines(s.get('headline', ''), hs) if s.get('fit') == 'hero' else rich_wrap(rich_upper(toks), F(ANTON, hs), 880)
            if len(lines) <= 3 or hs <= 80: break
            hs -= 6
        for k, ln in enumerate(lines[:3]):
            l = rich_layer(ln, F(ANTON, hs)); p = back(prog(t, k * 0.12, 0.35)); put(c, l, 520, y + l.height / 2, (0.7 + 0.3 * p) if p > 0 else 0, clamp(p * 1.6)); y += l.height + 10
        body = clean(s.get('body', ''))
        if body:
            d = ImageDraw.Draw(c); pb = eo(prog(t, 0.45, 0.4)); y += 20
            for l in wrap_balanced(d, body, F(INTERB, 52), 860)[:4]: put(c, tlayer(l, F(INTERB, 52), CHAR), 520, y + 30, 1.0, pb); y += 66
        img = IMG(s['images'][0]) if s.get('images') else None
        top, bottom = y + 40, 1380
        if img is not None and bottom - top >= 200:
            pr = eo(prog(t, 0.3, 0.55)); r = fit(img, 620, bottom - top); cy = top + (bottom - top) / 2
            glow(base, 520, int(cy), int(r.width * 0.6) + 40, int(r.height * 0.55) + 40, pr); put(base, r, 520, cy + 100 * (1 - pr), 1 + 0.05 * clamp((t - 0.85) / 5), pr)
        if self.cta:
            pc = back(prog(t, 0.9, 0.4)); put(c, pill(self.cta, fit_font(self.cta, INTERB, 40, 780), OR), 520, 1460, (0.8 + 0.2 * pc) if pc > 0 else 0, clamp(pc))
        base.alpha_composite(c); return base

    def scenes(self, need=None):
        sc = [('hook', 2.2, self.hook)]
        for i, (k, s) in enumerate(self.points):
            words = len(clean(' '.join([s.get('headline', ''), s.get('body', ''), s.get('reason', '')] + s['items'])).split())
            dur = round(min(4.0 if s['type'] == 'cut' else 5.0, 1.6 + 0.2 * words), 1)
            sc.append((k, dur, lambda t, i=i, s=s, dur=dur: self.point(t, i, s, dur)))
        sc.append(('end', 3.0, self.end))
        need = need or {}
        out = []
        for k, d, fn in sc:
            if k in need and need[k] + 0.45 > d and k.startswith('s'):
                nd = round(need[k] + 0.45, 2); s = dict(self.points)[k]; i = [x for x, _ in self.points].index(k)
                fn = lambda t, i=i, s=s, nd=nd: self.point(t, i, s, nd); d = nd
            out.append((k, round(max(d, need[k] + 0.45) if k in need else d, 2), fn))
        return out


def build(post):
    slides = parse_post(post['src'])
    cover = next((s for s in slides if s['type'] == 'cover'), None)
    groups = [s for s in slides if s['type'] == 'tiergroup' and s.get('letter', '').strip().upper()[:1] in ORDER and s['items']]
    if cover is None: return None
    if len(groups) < 2:
        # countdown: 2+ [tip] slides with a number (3, 2, 1), one scene each, highest number first
        tips = [s for s in slides if s['type'] == 'tip' and s.get('number', '').strip().isdigit() and s.get('headline')]
        if len(tips) < 2:
            points = [('s%d' % (i + 1), sl) for i, sl in enumerate(slides) if sl['type'] in STORY_TYPES]
            if not points: return None
            cta = next((sl for sl in slides if sl['type'] == 'cta'), {'images': []})
            return StoryReel(cover, points, dict(cta, text=cta_text_for(slides, post)))
        tiers = [(str(int(s['number'])), [(clean(s['headline']), clean(s['items'][0]) if s['items'] else '', s['images'][0] if s['images'] else None)])
                 for s in sorted(tips, key=lambda s: -int(s['number']))]
        return Reel(cover, tiers, cta_text_for(slides, post), numbered=True)
    tiers = []
    for g in groups:
        L = g['letter'].strip().upper()[:1]; items = []
        for k, it in enumerate(g['items'][:4]):
            name, _, reason = it.partition(':')
            items.append((clean(name), clean(reason), g['images'][k] if k < len(g['images']) else None))
        tiers.append((L, items))
    tiers.sort(key=lambda x: ORDER.index(x[0]))
    return Reel(cover, tiers, cta_text_for(slides, post))


def cta_text_for(slides, post):
    cta = next((s for s in slides if s['type'] == 'cta'), {})
    blob = ' '.join(clean(v) for v in cta.values() if isinstance(v, str))
    return 'Comment SPLIT for the free 4-day program' if 'SPLIT' in blob or 'SPLIT' in post['src'] else clean(cta.get('action', ''))


def sfx_sound(kind):
    """REP's three signature sounds, made from scratch (no samples, no licences): scan, reject, approve."""
    import numpy as np
    def tt(d): return np.arange(int(SR * d)) / SR
    if kind == 'scan':
        t = tt(0.45); return (0.16 * np.sin(2 * np.pi * (500 * t + 900 * t * t)) * np.sin(np.pi * t / 0.45)).astype(np.float32)
    if kind == 'reject':   # stamp thud + short buzz
        t = tt(0.3); thud = 0.9 * np.sin(2 * np.pi * (70 * t + 18 * (1 - np.exp(-t * 30)))) * np.exp(-t * 16)
        return (thud + 0.12 * np.sign(np.sin(2 * np.pi * 130 * t)) * np.exp(-t * 14)).astype(np.float32)
    t = tt(0.4); two = np.where(t < 0.1, np.sin(2 * np.pi * 660 * t), np.sin(2 * np.pi * 990 * t))   # approve: two-note ding
    return (0.3 * two * np.exp(-t * 7) + 0.6 * np.sin(2 * np.pi * 80 * t) * np.exp(-t * 20)).astype(np.float32)


def render(reel, out, need=None, voice=None):
    """Write the Reel to out; with voice ({key: float32 24 kHz}) each line starts 0.1 s into its scene."""
    scenes = reel.scenes(need)
    parts, tmpd = [], out + '.parts'
    os.makedirs(tmpd, exist_ok=True)
    for i, (_, dur, fn) in enumerate(scenes):
        part = os.path.join(tmpd, f'{i:02d}.mp4'); tmp = part + '.tmp.mp4'
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
        for f in range(int(round(dur * FPS))): p.stdin.write(fn(f / FPS).convert('RGB').tobytes())
        p.stdin.close()
        if p.wait() != 0: raise RuntimeError('ffmpeg failed on scene %d' % i)
        os.replace(tmp, part); parts.append(part)
    lst = os.path.join(tmpd, 'list.txt')
    with open(lst, 'w') as f: f.writelines(f"file '{x}'\n" for x in parts)
    total = sum(int(round(d * FPS)) for _, d, _ in scenes) / FPS
    tmp = out + '.tmp.mp4'
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst]
    wav = None
    fx = reel.sfx(need)
    if voice or fx:
        import numpy as np, wave
        track = np.zeros(int(total * SR) + SR, dtype=np.float32); at = 0.0
        for k, dur, _ in scenes:
            a = (voice or {}).get(k)
            if a is not None:
                i0 = int((at + 0.1) * SR); track[i0:i0 + len(a)] += a[:max(0, len(track) - i0)]
            at += int(round(dur * FPS)) / FPS
        if voice: track = track / float(np.abs(track).max() or 1)
        for at, kind in fx:   # under the voice, so every word stays clear
            a = sfx_sound(kind) * (0.45 if voice else 1.0); i0 = int(at * SR); n = max(0, min(len(a), len(track) - i0)); track[i0:i0 + n] += a[:n]
        pk = float(np.abs(track).max() or 1); track = (track / pk * 0.89 * 32767).astype('<i2')
        wav = os.path.join(tmpd, 'voice.wav')
        with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(track.tobytes())
        cmd += ['-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-t', f'{total:.3f}']
    else:
        cmd += ['-c', 'copy']
    subprocess.run(cmd + ['-movflags', '+faststart', tmp], check=True)
    os.replace(tmp, out)
    for x in parts + [lst] + ([wav] if wav else []): os.remove(x)
    os.rmdir(tmpd)
    return total


# ---------- voiceover (weeks/<monday>.voice.md, Kokoro TTS) ----------
# File format: the same "=== FRI | slug ===" headers as the week file, then one line per scene:
#   hook: ...   C: ...   B: ...   A: ...   S: ...   end: ...   (any tier letter; skip a key for no line there)
#   countdown posts use the numbers instead:   hook: ...   3: ...   2: ...   1: ...   end: ...
#   story Reels (any other post) use slide numbers:   hook: ...   s2: ...   s3: ...   end: ...
# Voice "Deep 3" (owner's pick, Dec 2026): 70% am_puck + 30% am_fenrir, speed 1.15, pitch x0.93.
SR = 24000
VOICE_MIX, VOICE_SPEED, VOICE_PITCH = (('am_puck', 0.7), ('am_fenrir', 0.3)), 1.15, 0.93

def voice_scripts(week):
    f = os.path.join(ROOT, 'weeks', week + '.voice.md')
    if not os.path.exists(f): return {}
    out, cur = {}, None
    for line in open(f).read().split('\n'):
        h = re.match(r'^\s*={3,}\s*([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9-]+)\s*={3,}\s*$', line)
        if h: cur = out.setdefault((h.group(1).upper(), h.group(2)), {}); continue
        kv = re.match(r'^\s*(hook|end|s[0-9]{1,2}|[SABCDFsabcdf]|[1-9])\s*:\s*(.+)$', line)
        if kv and cur is not None:
            k = kv.group(1); cur[k if k in ('hook', 'end') or re.match(r's[0-9]', k) else k.upper()] = kv.group(2).strip()
    return out

_tts = None
def speak(lines):
    """{key: text} -> {key: float32 mono 24 kHz}. REP_FAKE_TTS=1 makes timed beeps (for testing without Kokoro)."""
    global _tts
    import numpy as np
    if os.environ.get('REP_FAKE_TTS'):
        return {k: (0.2 * np.sin(np.arange(int(SR * len(v.split()) / 3.2)) * 2 * np.pi * 220 / SR)).astype(np.float32) for k, v in lines.items()}
    from kokoro import KPipeline
    if _tts is None:
        p = KPipeline(lang_code='a'); _tts = (p, sum(w * p.load_voice(n) for n, w in VOICE_MIX))
    p, voice = _tts; out = {}
    for k, text in lines.items():
        a = np.concatenate([np.asarray(x, dtype=np.float32) for _, _, x in p(text, voice=voice, speed=VOICE_SPEED)])
        # pitch down without changing length: resample to a longer clip, then time-compress back (ffmpeg, file to file)
        src, dst = f'/tmp/rep-tts-{k}.f32', f'/tmp/rep-tts-{k}-out.f32'
        a.tofile(src)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', src,
                        '-af', f'asetrate={SR * VOICE_PITCH:.0f},aresample={SR},atempo={1 / VOICE_PITCH:.5f}',
                        '-f', 'f32le', '-ar', str(SR), '-ac', '1', dst], check=True)
        out[k] = np.fromfile(dst, dtype=np.float32); os.remove(src); os.remove(dst)
    return out


# ---------- posting files: reel-final.mp4, cover.jpg, caption.md ----------
SPEED = 1.12   # reel-final.mp4 is the voiced (or animated) Reel sped up 1.12x: the file the owner posts
GRID_TOP, GRID_BOTTOM = 240, 1680   # Instagram's profile grid shows the centre 3:4 of a 9:16 Reel cover

def make_final(src, out, has_audio):
    cmd = ['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter:v', f'setpts=PTS/{SPEED}', '-r', str(FPS),
           '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p']
    cmd += ['-filter:a', f'atempo={SPEED}', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'] if has_audio else ['-an']
    subprocess.run(cmd + ['-movflags', '+faststart', out + '.tmp.mp4'], check=True)
    os.replace(out + '.tmp.mp4', out)
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)

def make_cover(reel, need, out):
    """Last frame of the hook scene, its content (title, accent, image, sub) moved and if needed scaled so it is
    centred inside the grid crop (y 240-1680), with the wordmark just inside the crop's top edge."""
    import numpy as np
    dur = reel.scenes(need)[0][1]
    fr = reel.hook((int(round(dur * FPS)) - 1) / FPS, mark=False).convert('RGB')
    a = np.asarray(fr).astype(int)
    ys, xs = np.nonzero(np.abs(a - np.array(CREAM)).max(axis=2) > 90)   # ink only: the soft glow stays out of the box
    c = canvas(mark=False)
    if len(xs):
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        top, bottom = GRID_TOP + 90, GRID_BOTTOM - 60           # room for the wordmark, margin at the bottom
        sc = min(1.0, 920 / (x1 - x0), (bottom - top) / (y1 - y0))
        if sc < 1: fr = fr.resize((int(W * sc), int(H * sc)), Image.LANCZOS); x0, x1, y0, y1 = [v * sc for v in (x0, x1, y0, y1)]
        dx, dy = W / 2 - (x0 + x1) / 2, (top + bottom) / 2 - (y0 + y1) / 2
        c.paste(fr, (int(round(dx)), int(round(dy))))
    else:
        c.paste(fr, (0, 0))
    wordmark(c, GRID_TOP + 32)
    c.convert('RGB').save(out, quality=95, subsampling=0, dpi=(72, 72))

def side_blocks(week, ext):
    """{(DAY, slug): text} from weeks/<week>.<ext> (voice.md / captions.md use the week file's headers)."""
    f = os.path.join(ROOT, 'weeks', f'{week}.{ext}')
    out, cur = {}, None
    if not os.path.exists(f): return out
    for line in open(f, encoding='utf-8').read().replace('\r\n', '\n').split('\n'):
        h = re.match(r'^\s*={3,}\s*([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9-]+)\s*={3,}\s*$', line)
        if h: cur = (h.group(1).upper(), h.group(2)); out[cur] = []
        elif cur: out[cur].append(line)
    return {k: '\n'.join(v).strip() for k, v in out.items()}

CAPTION_PARTS = (('instagram', r'instagram|ig'), ('pinned', r'pinned(\s+comment)?'), ('tiktok', r'tiktok|tik tok'))
def caption_parts(block):
    """'## Instagram' / '## Pinned comment' / '## TikTok' sections -> {instagram, pinned, tiktok}."""
    out, cur = {}, None
    for line in block.split('\n'):
        h = re.match(r'^\s*#{1,3}\s*(.+?)\s*$', line)
        key = next((k for k, rx in CAPTION_PARTS if h and re.fullmatch(rx, h.group(1), re.I)), None) if h else None
        if key: cur = key; out[cur] = []
        elif cur: out[cur].append(line)
    return {k: '\n'.join(v).strip() for k, v in out.items()}


def main(weeks):
    wdir = os.path.join(ROOT, 'weeks'); force = bool(os.environ.get('REP_FORCE'))
    only = [d for d in re.split(r'[\s,]+', os.environ.get('REP_ONLY', '').upper()) if d]   # REP_ONLY=MON,TUE (as render-week.js; the 2nd post of a day has no Reel)
    if not weeks: weeks = sorted(f[:-4] for f in os.listdir(wdir) if f.endswith('.txt'))
    for week in weeks:
        wf, od = os.path.join(wdir, week + '.txt'), os.path.join(OUT, week)
        mf = os.path.join(od, 'manifest.json')
        if not os.path.exists(wf) or not os.path.exists(mf): continue
        manifest = json.load(open(mf)); base = manifest.get('baseUrl', ''); scripts = voice_scripts(week)
        captions = side_blocks(week, 'captions.md'); voice_blocks = side_blocks(week, 'voice.md')
        for post in split_week(open(wf).read()):
            entry = next((p for p in manifest['posts'] if p['day'] == post['day'] and p['slug'] == post['slug']), None)
            if entry is None: continue   # render-week skipped it (missing images etc.)
            folder = f"{post['day'].lower()}-{post['slug']}"; pdir = os.path.join(od, folder); url = lambda f: f"{base}output/{week}/{folder}/{f}"
            tag = f"{week} {post['day']} {post['slug']}"
            reel = build(post); lines = scripts.get((post['day'], post['slug']))
            # "voice: off" in the post's voice.md block = silent on purpose (the voiceover test), so no warning
            muted = bool(re.search(r'^\s*voice\s*:\s*off\s*$', voice_blocks.get((post['day'], post['slug']), ''), re.M | re.I))
            if muted: lines = None

            # checks and captions run every time (cheap, and a caption edit never needs a render)
            warn = []
            if reel is not None and not lines and not muted:
                warn.append(f"No voiceover: add a \"=== {post['day']} | {post['slug']} ===\" entry to weeks/{week}.voice.md (every Reel should be voiced).")
            if reel is not None and lines:
                keys = [k for k, _, _ in reel.scenes()]
                extra = [k for k in lines if k not in keys]
                if extra: warn.append(f"Voice lines with no scene in this Reel (not spoken): {', '.join(extra)}. Scenes: {', '.join(keys)}.")
            second = bool(entry.get('tiktokOnly'))   # the day's 2nd post: slides and TikTok caption, no Reel, voice or Instagram
            if second:
                warn = []
                if (post['day'], post['slug']) in side_blocks(week, 'reels.md'): warn.append(f'This is a TikTok-only post: take it out of weeks/{week}.reels.md.')
            cap = captions.get((post['day'], post['slug']))
            cap_file = os.path.join(pdir, 'caption.md')
            if cap:
                with open(cap_file, 'w', encoding='utf-8') as f: f.write(f"# {post['day']} | {post['slug']}\n\n{cap}\n")
                entry['caption'] = url('caption.md'); entry['captions'] = caption_parts(cap)
                miss = [k for k, _ in CAPTION_PARTS if not entry['captions'].get(k) and (k == 'tiktok' or not second)]
                if miss: warn.append(f"Caption is missing: {', '.join(miss)} (weeks/{week}.captions.md).")
            else:
                if os.path.exists(cap_file): os.remove(cap_file)
                entry.pop('caption', None); entry.pop('captions', None)
                warn.append(f"No caption: add a \"=== {post['day']} | {post['slug']} ===\" entry to weeks/{week}.captions.md.")
            entry['reelWarnings'] = warn
            for w in warn: print(f"{tag}: {w}")

            if second: continue
            done = all(os.path.exists(os.path.join(pdir, f)) for f in ('reel-final.mp4', 'cover.jpg'))
            if reel is None or (only and post['day'] not in only) or (not force and entry.get('reelHash') == entry.get('hash') and done): continue
            secs = render(reel, os.path.join(pdir, 'reel-animated.mp4'))
            entry['animatedVideo'] = url('reel-animated.mp4'); entry['animatedSeconds'] = round(secs, 1)
            print(f"{tag}: animated reel {secs:.1f}s")
            need, src = None, os.path.join(pdir, 'reel-animated.mp4')
            for k in ('voicedVideo', 'voicedSeconds'): entry.pop(k, None)
            if os.path.exists(os.path.join(pdir, 'reel-voiced.mp4')): os.remove(os.path.join(pdir, 'reel-voiced.mp4'))
            if lines:
                audio = speak(lines); need = {k: len(a) / SR for k, a in audio.items()}
                vs = render(reel, os.path.join(pdir, 'reel-voiced.mp4'), need, audio)
                entry['voicedVideo'] = url('reel-voiced.mp4'); entry['voicedSeconds'] = round(vs, 1)
                src = os.path.join(pdir, 'reel-voiced.mp4')
                print(f"{tag}: voiced reel {vs:.1f}s")
            fs_ = make_final(src, os.path.join(pdir, 'reel-final.mp4'), bool(lines) or bool(reel.sfx(need)))
            entry['finalVideo'] = url('reel-final.mp4'); entry['finalSeconds'] = round(fs_, 1); entry['finalVoiced'] = bool(lines)
            make_cover(reel, need, os.path.join(pdir, 'cover.jpg')); entry['cover'] = url('cover.jpg')
            entry['reelHash'] = entry.get('hash')
            print(f"{tag}: final reel {fs_:.1f}s ({'voiced' if lines else 'no voice'}), cover.jpg")
        with open(mf, 'w') as f: f.write(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main([os.path.basename(a).replace('.txt', '') for a in sys.argv[1:]])
