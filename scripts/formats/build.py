#!/usr/bin/env python3
"""New Reel formats, made from the week files. Runs after render-week.js and animated-reel.py.

    python3 scripts/formats/build.py [<monday> ...]          write the Reel of every post listed in weeks/<monday>.reels.md
    python3 scripts/formats/build.py --try <txt> <reels.md> <DAY> <out dir>      one post from any files (tests, previews)

weeks/<monday>.reels.md uses the week file's "=== DAY | slug ===" headers. A post without an entry keeps its old Reel.
Lifts, reasons, pictures and stamps come from the post's [cut] slides (an audit: the DELETED / KEPT rows of its [sheet]), the
ending from its [cta]. The entry adds the format and the words only the Reel has. " | " = line break, **bold** = orange.

    === WED | january-plan-four-too-many ===
    format: swipe                                   3 to 8 lifts, 1 to 4 kept
    hook: REP is swiping | on your workout
    nope: Leg press? | Nope.                        the fake-out on the last card, then
    stays: Wait. | That stays.
    matches: 2 **matches**
    tagline: 4 famous lifts. All deleted.
    done: You're IN ✓                               every format: the button after the tap

    format: pick-one                                3 to 8 lifts, exactly 1 kept
    hook: 4 rows. **1** stays.
    ask: Pick yours. 3 seconds.
    duel: B or C?                                   letters follow the order of the lifts; one is the kept lift
    stays: C stays.

    format: pick-two                                4 to 8 lifts or days, exactly 2 deleted
    hook / ask                                      as in pick-one
    left: 4 days
    tagline: Same muscles, twice.
    + Day 1: Chest, back, delts                     2 to 7 rows, default = the post's last [sheet]

    format: notifications                           a [sheet] with 3 to 8 "- Lift: 2 x 6-10" rows
    hook: Your legs on a 25-set leg day
    count: Set 25 | 10 sets                         the second number must equal the sheet's sets
    rep: you needed 10.
    plan: 5 lifts. 10 sets.
    tagline: 2 hard sets each. Leg day done.
    > Quads: great set. love this                   6 to 12 messages

    format: chat                                    3 to 8 lifts, 1 to 4 kept, and a [sheet] with their sets
    grid: 6 **lifts**
    left: left
    stay: 2 stay
    ring: **4** sets                                must equal the sheet's sets
    ring-done: Chest **done**
    > me: chest day took 2 hours                    me, REP, me, REP, me
    >> me: that's it??                              the last two texts: me, REP

Optional in any entry:
    reel-voice: on                                  default = off. REP says the words on screen; scenes stretch to fit him
    pill: Follow @repexplains                       default = the [cta] action
    end-image: rep-thumbs-up                        default = the [cta] image
    order: Bench press, Back squat, ...             all lifts in this order
    options: Dumbbell row, Inverted row, ...        only these lifts
    pictures: leg-press, crunch, ...                pictures for [sheet] rows, in order; "none" = a list without pictures (notifications only)
    - Deadlift: Your lower back | quits first.      a shorter reason for a lift in the post

Writes the post's reel-final.mp4 and cover.jpg plus reel-plan.json (what reel-review checks), and the same manifest fields as the
old Reel. Env: REP_ONLY=WED,THU, REP_FORCE=1. Needs Pillow, numpy, playwright (node) and ffmpeg.
"""
import hashlib, importlib.util, json, os, re, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import sound
_s = importlib.util.spec_from_file_location('old_reel', os.path.join(ROOT, 'scripts', 'animated-reel.py'))
old = importlib.util.module_from_spec(_s); _s.loader.exec_module(old)

NEEDS = {'swipe': ['hook', 'nope', 'stays', 'matches', 'tagline', 'done'],
         'pick-one': ['hook', 'ask', 'duel', 'stays', 'done'],
         'pick-two': ['hook', 'ask', 'left', 'tagline', 'done'],
         'notifications': ['hook', 'count', 'rep', 'plan', 'tagline', 'done'],
         'chat': ['grid', 'left', 'stay', 'ring', 'ring-done', 'done']}
OPTIONAL = {'format', 'reel-voice', 'pill', 'end-image', 'order', 'options', 'pictures'}
AVATAR = 'rep-one-finger'   # REP's face in the chat and notification formats
CODE = ['build.py', 'sound.py', 'film.js', 'engine.js', 'page.html', 'base.css', 'it.woff2', 'grain.png', 'cover.html', 'cover.js', 'cover-shot.js']
MAX_SECONDS = 25

VOICE = [old.VOICE_MIX, old.VOICE_SPEED, old.VOICE_PITCH, old.SPEED]   # REP's voice, as heard in the old Reels (which play 1.12x faster)

class Problem(Exception): pass
sha = lambda b: hashlib.sha256(b if isinstance(b, bytes) else b.encode()).hexdigest()
count = lambda t: len(flat(t.replace('|', ' ')).split())
flat = lambda t: re.sub(r'\s+', ' ', old.clean(t)).strip()


def reel_entries(path):
    """{(DAY, slug): {'keys': {...}, 'reasons': {lift: reason}}}"""
    out, cur = {}, None
    if not os.path.exists(path): return out
    for n, line in enumerate(open(path, encoding='utf-8').read().replace('\r\n', '\n').split('\n'), 1):
        h = re.match(r'^\s*={3,}\s*([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9-]+)\s*={3,}\s*$', line)
        if h: cur = out.setdefault((h.group(1).upper(), h.group(2)), {'keys': {}, 'reasons': {}, 'open': [], 'close': [], 'rows': []}); continue
        if cur is None or not line.strip(): continue
        t, w = re.match(r'^\s*(>>?)\s*([^:>]+?)\s*:\s*(.+?)\s*$', line), re.match(r'^\s*\+\s+(.+?)\s*:\s*(.+?)\s*$', line)
        if t: cur['open' if t.group(1) == '>' else 'close'].append({'who': t.group(2), 'text': t.group(3)}); continue
        if w: cur['rows'].append({'name': w.group(1), 'value': w.group(2)}); continue
        r, k = re.match(r'^\s*-\s+(.+?)\s*:\s*(.+?)\s*$', line), re.match(r'^\s*([a-z][a-z0-9-]*)\s*:\s*(.+?)\s*$', line)
        if r: cur['reasons'][r.group(1)] = r.group(2)
        elif k: cur['keys'][k.group(1)] = k.group(2)
        else: raise Problem(f'{os.path.basename(path)} line {n}: "{line.strip()}" is not "key: words", "- Lift: reason", "> Who: text" or "+ Day 1: Legs".')
    return out


def swipe_order(lifts):
    """Kept cards spread out between the deleted ones; a kept card always last (the fake-out)."""
    dead, kept = [l for l in lifts if not l['kept']], [l for l in lifts if l['kept']]
    out, mid = [], kept[:-1]
    for i, l in enumerate(dead):
        out.append(l)
        while mid and i + 1 >= (len(kept) - len(mid)) * len(dead) / len(kept): out.append(mid.pop(0))
    return out + mid + kept[-1:]


def make_spec(post, entry):
    """The page's data, all of it from the week files. Raises Problem with a plain sentence when something is missing."""
    k, slides = entry['keys'], old.parse_post(post['src']); fmt = k.get('format', '')
    if fmt not in NEEDS: raise Problem(f'format "{fmt}" is not one of: {", ".join(NEEDS)}.')
    miss = [x for x in NEEDS[fmt] if not k.get(x)]
    if miss: raise Problem(f'a {fmt} Reel also needs: {", ".join(miss)}.')
    odd = [x for x in k if x not in OPTIONAL and x not in NEEDS[fmt]]
    if odd: raise Problem(f'unknown line for a {fmt} Reel: {", ".join(odd)}.')
    lifts = post_lifts(slides, k.get('pictures'))
    names = {l['name'].lower(): l for l in lifts}
    for name, reason in entry['reasons'].items():
        if name.lower() not in names: raise Problem(f'"{name}" is not a lift in this post ({", ".join(l["name"] for l in lifts)}).')
        names[name.lower()]['reason'] = reason
    for x in ('order', 'options'):
        if not k.get(x): continue
        want = [y.strip().lower() for y in k[x].split(',')]; odd = [y for y in want if y not in names]
        if odd or len(set(want)) != len(want) or (x == 'order' and len(want) != len(lifts)): raise Problem(f'{x} must name lifts from the post, once each: {", ".join(l["name"] for l in lifts)}.')
        lifts = [names[y] for y in want]
    for l in lifts:
        if not l['reason'] and (not l['kept'] or fmt in ('swipe', 'pick-one')): raise Problem(f'"{l["name"]}" has no reason. Add "- {l["name"]}: why" to its reels.md entry.')
        if l['reason'] and l['reason'][-1] not in '.!?': l['reason'] += '.'
    cta = next((s for s in slides if s['type'] == 'cta'), None)
    if not cta or not cta.get('headline') or not cta.get('body'): raise Problem('the post has no [cta] headline and body, so there is no ending.')
    spec = {'format': fmt, **{x: k[x] for x in NEEDS[fmt] if x != 'done'}, 'stamps': {'deleted': 'DELETED', 'kept': 'KEPT'}, 'lifts': lifts,
            'end': {'headline': cta['headline'], 'body': cta['body'], 'pill': k.get('pill') or cta.get('action', ''), 'done': k['done'],
                    'image': k.get('end-image') or (cta['images'] + [''])[0]}}
    if not spec['end']['pill']: raise Problem('the end button has no words: add "pill:" or an action in the [cta].')
    SHAPE[fmt](spec, k, entry, slides); spec['thumb'] = thumb(spec, slides)
    if k.get('reel-voice', 'off').lower() not in ('on', 'off'): raise Problem('reel-voice is on or off.')
    if k.get('reel-voice', '').lower() == 'on': spec['voice'] = VOICE
    if re.search(r'\bcuts?\b', ' '.join(words_in(spec)), re.I): raise Problem('the word "Cut" can\'t be on screen.')
    for im in pictures(spec):
        if old.IMG(im) is None: raise Problem(f'no picture called "{im}" in library/.')
    return spec


def walk(x):
    if isinstance(x, dict):
        yield x
        for v in x.values(): yield from walk(v)
    elif isinstance(x, list):
        for v in x: yield from walk(v)
pictures = lambda spec: [d['image'] for d in walk(spec) if 'image' in d]
words_in = lambda spec: [v for d in walk(spec) for k, v in d.items() if isinstance(v, str) and k not in ('image', 'format')]
sheet_sets = lambda s: [(flat(n), int(m.group(1)), m.group(1)) for it in s['items'] for n, _, v in [it.partition(':')] for m in [re.match(r'^\s*(\d+)\s*[x×]\s*\d', v)] if m]


def post_lifts(slides, pics):
    """[cut] items, or the DELETED / KEPT rows of a [sheet] (an audit; it has no pictures, so "pictures:" names them)."""
    out, pics = [], [x.strip() for x in (pics or '').split(',') if x.strip()]
    for s in slides:
        if s['type'] != 'cut': continue
        for i, it in enumerate(s['items']):
            name, _, reason = it.partition(':')
            out.append({'name': flat(name), 'reason': flat(reason), 'kept': s.get('verdict', '').lower() == 'kept', 'image': (s['images'] + [''] * 9)[i]})
    if out: return out
    for s in slides:
        rows = [it.partition(':') for it in s['items'] if re.search(r':\s*(DELETED|KEPT)\s*$', it)] if s['type'] == 'sheet' else []
        if len(rows) >= 3:
            return [{'name': flat(n), 'reason': '', 'kept': v.strip() == 'KEPT', 'image': pics[i] if i < len(pics) else slug(n)} for i, (n, _, v) in enumerate(rows)]
    return []
slug = lambda n: re.sub(r'[^a-z0-9]+', '-', flat(n).lower()).strip('-')

def both(lifts, lo, hi, fmt):
    if not lo <= len(lifts) <= hi: raise Problem(f'a {fmt} Reel takes {lo} to {hi} lifts, this one has {len(lifts)}.')
    d = sum(not l['kept'] for l in lifts)
    if not d or d == len(lifts): raise Problem(f'a {fmt} Reel needs at least 1 deleted and 1 kept lift.')
    return d

def shape_swipe(spec, k, entry, slides):
    n = len(spec['lifts']) - both(spec['lifts'], 3, 8, 'swipe')
    if n > 4: raise Problem('a swipe Reel takes at most 4 kept lifts.')
    if not k.get('order'): spec['lifts'] = swipe_order(spec['lifts'])
    if not spec['lifts'][-1]['kept']: raise Problem('the last card in a swipe Reel is the fake-out, so it has to be a kept lift.')

def shape_pick_one(spec, k, entry, slides):
    L = spec['lifts']; d = both(L, 3, 8, 'pick-one')
    if len(L) - d != 1: raise Problem(f'a pick-one Reel keeps exactly 1 lift, this one keeps {len(L) - d}. Use "options:" to list the ones in the Reel.')
    for i, l in enumerate(L): l['letter'] = 'ABCDEFGH'[i]
    kept = next(l['letter'] for l in L if l['kept']); two = re.findall(r'\b[A-H]\b', flat(k['duel']))
    if len(two) != 2 or kept not in two or two[0] == two[1] or any(x > L[-1]['letter'] for x in two): raise Problem(f'duel must name two options by letter, one of them {kept} (the one that stays).')
    if re.findall(r'\b[A-H]\b', flat(k['stays'])) != [kept]: raise Problem(f'stays must name {kept}, the lift the post keeps.')
    spec['rival'] = next(i for i, l in enumerate(L) if l['letter'] in two and not l['kept'])

def shape_pick_two(spec, k, entry, slides):
    d = both(spec['lifts'], 4, 8, 'pick-two')
    if d != 2: raise Problem(f'a pick-two Reel deletes exactly 2, this post deletes {d}.')
    rows = entry['rows'] or [{'name': flat(n), 'value': flat(v)} for n, _, v in (it.partition(':') for it in [s for s in slides if s['type'] == 'sheet'][-1]['items'])]
    if not 2 <= len(rows) <= 7: raise Problem('the plan that is left takes 2 to 7 rows ("+ Day 1: Legs" lines).')
    spec['rows'] = [dict(r, rest=r['value'].lower() == 'rest') for r in rows]

def shape_notifications(spec, k, entry, slides):
    sheet = next((s for s in reversed(slides) if s['type'] == 'sheet' and len(sheet_sets(s)) >= 3), None)
    if not sheet: raise Problem('a notifications Reel needs a [sheet] with "- Lift: 2 x 6-10" rows.')
    rows = sheet_sets(sheet); pics = [x.strip() for x in k.get('pictures', '').split(',') if x.strip()]
    if len(rows) > 8: raise Problem(f'a notifications Reel takes 3 to 8 lifts, this one has {len(rows)}.')
    m = re.match(r'^(\D+?)\s*(\d+)\s*\|\s*(\d+)\s*(\D+)$', k['count'])
    if not m: raise Problem('count looks like "Set 25 | 10 sets".')
    if int(m.group(3)) != sum(r[1] for r in rows): raise Problem(f'count says {m.group(3)}, but the sheet adds up to {sum(r[1] for r in rows)} sets.')
    if not 6 <= len(entry['open']) <= 12: raise Problem('a notifications Reel needs 6 to 12 "> Quads: ..." messages.')
    spec.update(count={'before': m.group(1), 'many': int(m.group(2)), 'few': int(m.group(3)), 'after': m.group(4).strip()}, messages=entry['open'], avatar={'image': AVATAR}, lifts=[],
                rows=[{'name': n, 'value': v + '×', **({} if pics == ['none'] else {'image': pics[i] if i < len(pics) else slug(n)})} for i, (n, _, v) in enumerate(rows)])

def shape_chat(spec, k, entry, slides):
    d = both(spec['lifts'], 3, 8, 'chat'); spec['lifts'].sort(key=lambda l: l['kept'])
    if len(spec['lifts']) - d > 4: raise Problem('a chat Reel takes at most 4 kept lifts.')
    who = lambda ms: [m['who'].lower() for m in ms]
    if who(entry['open']) != ['me', 'rep', 'me', 'rep', 'me'] or who(entry['close']) != ['me', 'rep']: raise Problem('a chat Reel needs 5 opening texts ("> me:", "> REP:", me, REP, me) and 2 closing ones (">> me:", ">> REP:").')
    for x in ('open', 'close'): spec[x] = [{'text': m['text'], 'me': m['who'].lower() == 'me'} for m in entry[x]]
    sets = sum(r[1] for s in slides if s['type'] == 'sheet' for r in sheet_sets(s)); said = re.findall(r'\d+', flat(k['ring']))
    if said != [str(sets)]: raise Problem(f'ring must say {sets}, the sets on the post\'s sheet.')
    if not 1 <= sets <= 16: raise Problem('the ring takes 1 to 16 sets.')
    spec.update(sets=sets, avatar={'image': AVATAR})

SHAPE = {'swipe': shape_swipe, 'pick-one': shape_pick_one, 'pick-two': shape_pick_two, 'notifications': shape_notifications, 'chat': shape_chat}


def thumb(spec, slides):
    """What cover.jpg shows: the [cover] slide's words and pose. "Your chest day has | 4 lifts too many", else the title over the accent."""
    c = next((s for s in slides if s['type'] == 'cover'), {}); title, accent = flat(c.get('title', '').replace('|', ' ')), flat(c.get('accent', '').replace('|', ' '))
    if not title or not accent or not c.get('images'): raise Problem('the [cover] needs a title, an accent and an image, the Reel cover is made from them.')
    m = re.match(r'^(.*\S)\s+(\d+ .*too many)\.?$', title); L = spec['lifts']; dead = [l for l in L if not l['kept']]
    t = {'kicker': m.group(1) if m else title, 'punch': m.group(2) if m else re.sub(r'\.$', '', accent), 'pose': {'image': c['images'][0]}}
    stem = lambda x: {re.sub(r's$', '', w) for w in re.findall(r'[a-z]+', x.lower())}
    if dead: t['dead'] = max(dead, key=lambda l: len(stem(l['name']) & stem(accent)))   # the lift the cover says goes first
    if spec['format'] == 'pick-one': t['lifts'] = [t['dead']] + [l for l in L if l is not t['dead']][:3]
    if spec['format'] == 'notifications': t['messages'] = spec['messages'][:2]
    if spec['format'] == 'chat': t['said'] = [spec['open'][0]['text'], spec['open'][3]['text']]
    return t


def spec_hash(spec, extra=''):
    pics = pictures(spec)
    code = [sha(open(os.path.join(HERE, f), 'rb').read()) for f in CODE + [spec['format'] + '.js']]
    return sha(json.dumps([spec, code, [sha(open(old.LIBRARY[old.lib_key(p)], 'rb').read()) for p in pics], extra], sort_keys=True))


def node(*a, js='film.js', **kw):
    env = dict(os.environ)
    if 'NODE_PATH' not in env: env['NODE_PATH'] = os.pathsep.join([os.path.join(ROOT, 'node_modules'), subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()])
    r = subprocess.run(['node', os.path.join(HERE, js), *a], env=env, stdout=subprocess.PIPE, text=True, **kw)
    if r.returncode: raise RuntimeError(js + ' failed')
    return r.stdout


def page(spec, tmp):
    """A folder with the page, its data and trimmed pictures."""
    for f in ['page.html', 'cover.html', 'cover.js', 'engine.js', 'base.css', 'it.woff2', 'grain.png', spec['format'] + '.js']: shutil.copy(os.path.join(HERE, f), tmp)
    seen = {}
    def pic(name):
        key = old.lib_key(name)
        if key not in seen:
            im = Image.open(old.LIBRARY[key]).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 12)).getbbox())
            im.thumbnail((1000, 1200)); seen[key] = (f'p{len(seen)}.png', im.width / im.height); im.save(os.path.join(tmp, seen[key][0]))
        return seen[key]
    spec = json.loads(json.dumps(spec))
    for d in list(walk(spec)):
        if 'image' in d: d['img'], shape = pic(d['image']); d['wide'] = shape > .7
    with open(os.path.join(tmp, 'spec.js'), 'w', encoding='utf-8') as f: f.write('window.SPEC=' + json.dumps(spec, ensure_ascii=False))


def sayable(t):
    """Screen words -> words Kokoro reads right."""
    for a, b in [(r'\blbs?\b\.?(?=\s+[A-Z])', 'pounds.'), (r'\blbs?\b', 'pounds'), (r'\bDB\b', 'dumbbell'), (r'\bRDLs?\b', 'R D L'), (r'\bJan (\d+)\b', lambda m: 'January ' + nth(m.group(1))),
                 (r'(?i)\bcomment "(\w+)([.!?]?)"', lambda m: f'comment the word {m.group(1).lower()}{m.group(2)}'), (r'(\d)\s*[x×]\b', r'\1 times'), (r'\?\?+', '?'), (r'[✓"]', '')]: t = re.sub(a, b, t)
    t = t.strip()
    return t if re.search(r'[.!?]$', t) else t + ('?' if re.match(r'(?i)(how|what|which|why|who|when|where)\b', t) else '.')
def nth(n): n = int(n); return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"

def speak(lines):
    """{text: 48 kHz samples}: REP's voice at the pace people know it, silence trimmed, every line equally loud."""
    out = {}
    for t, a in zip(lines, old.speak({f'{os.getpid()}-{i}': sayable(t) for i, t in enumerate(lines)}).values()):
        a = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(old.SR), '-ac', '1', '-i', '-', '-af', f'atempo={old.SPEED}', '-ar', str(sound.SR), '-f', 'f32le', '-'], input=a.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
        a = np.frombuffer(a, '<f4').astype(float); loud = np.flatnonzero(np.abs(a) > .015*np.abs(a).max()); a = a[max(0, loud[0] - 960):loud[-1] + 2400]
        a[:240] *= np.linspace(0, 1, 240); a[-960:] *= np.linspace(1, 0, 960); a *= .2/np.sqrt(np.mean(a[np.abs(a) > .02*np.abs(a).max()]**2)); out[t] = np.tanh(a*1.1)/1.1
    return out


def make(spec, out, stills=None):
    """reel-final.mp4, cover.jpg and reel-plan.json into out/. stills: only PNGs at these times (previews). Returns the plan."""
    os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='reel-') as tmp:
        page(spec, tmp); plan = json.loads(node(tmp, 'plan')); said = {}
        if spec.get('voice'):   # the page lists the lines, Kokoro says them, their lengths go back into the page and it plans again
            said = speak(plan['lines']); page(dict(spec, say={t: round(len(a)/sound.SR, 3) for t, a in said.items()}), tmp); plan = json.loads(node(tmp, 'plan'))
        plan.pop('lines', None)
        plan['spec'] = spec
        ts = [t for t in (stills or '').split(',') if t]
        if not ts or 'cover' in ts: plan['warnings'] += json.loads(node(tmp, os.path.join(tmp, 'c-cover.png'), js='cover-shot.js'))
        if ts:
            if 'cover' in ts: shutil.copy(os.path.join(tmp, 'c-cover.png'), os.path.join(out, 'still-cover.png')); ts.remove('cover')
            if ts: node(tmp, 'still', ','.join(ts), os.path.join(out, 'still-'))
            return plan
        sound.make(plan, os.path.join(tmp, 'a.wav'), [(v['from'], said[v['text']]) for v in plan['voice']]); node(tmp, 'film', os.path.join(tmp, 'v.mp4'))
        mp4 = os.path.join(out, 'reel-final.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(tmp, 'v.mp4'), '-i', os.path.join(tmp, 'a.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                        '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', mp4 + '.tmp.mp4'], check=True)
        os.replace(mp4 + '.tmp.mp4', mp4)
        Image.open(os.path.join(tmp, 'c-cover.png')).convert('RGB').save(os.path.join(out, 'cover.jpg'), quality=95, subsampling=0, dpi=(72, 72))
    with open(os.path.join(out, 'reel-plan.json'), 'w', encoding='utf-8') as f: json.dump(plan, f, ensure_ascii=False, indent=1); f.write('\n')
    return plan


def main(weeks):
    wdir = os.path.join(ROOT, 'weeks'); force = bool(os.environ.get('REP_FORCE')); bad = 0
    only = [d for d in re.split(r'[\s,]+', os.environ.get('REP_ONLY', '').upper()) if d]
    for week in weeks or sorted(f[:-9] for f in os.listdir(wdir) if f.endswith('.reels.md')):
        mf = os.path.join(ROOT, 'output', week, 'manifest.json'); wf = os.path.join(wdir, week + '.txt')
        if not os.path.exists(mf) or not os.path.exists(wf): continue
        manifest = json.load(open(mf)); before = json.dumps(manifest); base = manifest.get('baseUrl', '')
        try: entries = reel_entries(os.path.join(wdir, week + '.reels.md'))
        except Problem as e: print(f'ERROR {week}: {e}'); bad += 1; continue
        undo = []
        for post in old.split_week(open(wf, encoding='utf-8').read()):
            key = (post['day'], post['slug']); m = next((p for p in manifest['posts'] if (p['day'], p['slug']) == key), None); entry = entries.pop(key, None)
            if m is None: continue
            tag, folder = f'{week} {key[0]} {key[1]}', f'{key[0].lower()}-{key[1]}'; pdir = os.path.join(ROOT, 'output', week, folder)
            if entry is None:
                if m.pop('formatHash', None):   # the entry was removed: animated-reel.py makes the old Reel again
                    for x in ('reelFormat', 'reelHash'): m.pop(x, None)
                    undo.append(key[0]); p = os.path.join(pdir, 'reel-plan.json')
                    if os.path.exists(p): os.remove(p)
                continue
            m['reelWarnings'] = [w for w in m.get('reelWarnings', []) if not w.startswith(('No voiceover', 'Voice lines with no scene', 'Reel: '))]
            try:
                spec = make_spec(post, entry); h = spec_hash(spec, m.get('hash', ''))
                done = m.get('formatHash') == h and all(os.path.exists(os.path.join(pdir, f)) for f in ('reel-final.mp4', 'cover.jpg', 'reel-plan.json'))
                if (only and key[0] not in only) or (done and not force): m['reelWarnings'] += m.get('formatWarnings', []); continue
                plan = make(spec, pdir); url = lambda f: f'{base}output/{week}/{folder}/{f}'
                warn = ['Reel: ' + w for w in plan['warnings']]
                if plan['seconds'] > MAX_SECONDS: warn.append(f"Reel: {plan['seconds']:.1f} s is over {MAX_SECONDS} s. " + ('Turn reel-voice off, or use shorter reasons.' if plan['voice'] else 'Use shorter reasons or fewer lifts.'))
                m.update(finalVideo=url('reel-final.mp4'), finalSeconds=round(plan['seconds'], 1), finalVoiced=bool(plan['voice']), cover=url('cover.jpg'), reelFormat=spec['format'], formatHash=h, formatWarnings=warn)
                m['reelWarnings'] += warn; print(f"{tag}: {spec['format']} Reel {plan['seconds']:.1f}s" + ''.join(f'\n  {w}' for w in warn))
            except Problem as e: m['reelWarnings'].append(f'Reel: {e}'); print(f'ERROR {tag}: {e}'); bad += 1
            except Exception as e: m['reelWarnings'].append('Reel: could not be made, see the Actions log.'); print(f'ERROR {tag}: {type(e).__name__}: {e}'); bad += 1
        for d, s in entries: print(f'ERROR {week}: reels.md has {d} | {s}, but the week file has no such post.'); bad += 1
        if json.dumps(manifest) != before:
            with open(mf, 'w') as f: f.write(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
        if undo: subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'animated-reel.py'), week], env=dict(os.environ, REP_ONLY=','.join(undo)), check=True)
    return bad


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--try']:
        txt, reels, day, out = a[1:5]
        post = next(p for p in old.split_week(open(txt, encoding='utf-8').read()) if p['day'] == day.upper())
        try: plan = make(make_spec(post, reel_entries(reels)[(post['day'], post['slug'])]), out, os.environ.get('REP_STILLS'))
        except Problem as e: sys.exit(f'ERROR {day}: {e}')
        if os.environ.get('REP_SAY'): print(*(f"  {v['from']:6.2f}-{v['to']:5.2f} {v['text']}" for v in plan['voice']), sep='\n')
        print(f"{plan['spec']['format']} {plan['seconds']:.1f}s, {len(plan['spec']['lifts'])} lifts, squeeze {plan['squeeze']}", *plan['warnings'], sep='\n  ')
    else: sys.exit(1 if main([re.sub(r'\.(txt|reels\.md)$', '', os.path.basename(x)) for x in a]) else 0)
