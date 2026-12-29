#!/usr/bin/env python3
"""New Reel formats, made from the week files. Runs after render-week.js and animated-reel.py.

    python3 scripts/formats/build.py [<monday> ...]          write the Reel of every post listed in weeks/<monday>.reels.md
    python3 scripts/formats/build.py --try <txt> <reels.md> <DAY> <out dir>      one post from any files (tests, previews)

weeks/<monday>.reels.md uses the week file's "=== DAY | slug ===" headers. A post without an entry keeps its old Reel.
Lifts, reasons, pictures and stamps come from the post's [cut] slides, the ending from its [cta]. The entry adds the format and
the words only the Reel has:

    === WED | january-plan-four-too-many ===
    format: swipe
    hook: REP is swiping | on your workout          " | " = line break, **bold** = orange
    nope: Leg press? | Nope.                        the fake-out on the last card, then
    stays: Wait. | That stays.
    matches: 2 **matches**
    tagline: 4 famous lifts. All deleted.
    done: You're IN ✓                               the button after the tap
    pill: Follow @repexplains                       optional, default = the [cta] action
    end-image: rep-thumbs-up                        optional, default = the [cta] image
    order: Bench press, Back squat, ...             optional
    - Deadlift: Your lower back | quits first.      optional shorter reason for a lift in the post

Writes the post's reel-final.mp4 and cover.jpg plus reel-plan.json (what reel-review checks), and the same manifest fields as the
old Reel. Env: REP_ONLY=WED,THU, REP_FORCE=1. Needs Pillow, numpy, playwright (node) and ffmpeg.
"""
import hashlib, importlib.util, json, os, re, shutil, subprocess, sys, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import sound
_s = importlib.util.spec_from_file_location('old_reel', os.path.join(ROOT, 'scripts', 'animated-reel.py'))
old = importlib.util.module_from_spec(_s); _s.loader.exec_module(old)

NEEDS = {'swipe': ['hook', 'nope', 'stays', 'matches', 'tagline', 'done']}
OPTIONAL = {'format', 'pill', 'end-image', 'order'}
CODE = ['build.py', 'sound.py', 'film.js', 'engine.js', 'page.html', 'base.css', 'it.woff2', 'grain.png']
MAX_SECONDS = 25

class Problem(Exception): pass
sha = lambda b: hashlib.sha256(b if isinstance(b, bytes) else b.encode()).hexdigest()
flat = lambda t: re.sub(r'\s+', ' ', old.clean(t)).strip()


def reel_entries(path):
    """{(DAY, slug): {'keys': {...}, 'reasons': {lift: reason}}}"""
    out, cur = {}, None
    if not os.path.exists(path): return out
    for n, line in enumerate(open(path, encoding='utf-8').read().replace('\r\n', '\n').split('\n'), 1):
        h = re.match(r'^\s*={3,}\s*([A-Za-z]{3})[A-Za-z]*\s*\|\s*([a-z0-9-]+)\s*={3,}\s*$', line)
        if h: cur = out.setdefault((h.group(1).upper(), h.group(2)), {'keys': {}, 'reasons': {}}); continue
        if cur is None or not line.strip(): continue
        r, k = re.match(r'^\s*-\s+(.+?)\s*:\s*(.+?)\s*$', line), re.match(r'^\s*([a-z][a-z0-9-]*)\s*:\s*(.+?)\s*$', line)
        if r: cur['reasons'][r.group(1)] = r.group(2)
        elif k: cur['keys'][k.group(1)] = k.group(2)
        else: raise Problem(f'{os.path.basename(path)} line {n}: "{line.strip()}" is not "key: words" or "- Lift: reason".')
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
    lifts = []
    for s in slides:
        if s['type'] != 'cut': continue
        for i, it in enumerate(s['items']):
            name, _, reason = it.partition(':')
            lifts.append({'name': flat(name), 'reason': flat(reason), 'kept': s.get('verdict', '').lower() == 'kept', 'image': (s['images'] + [''] * 9)[i]})
    names = {l['name'].lower(): l for l in lifts}
    for name, reason in entry['reasons'].items():
        if name.lower() not in names: raise Problem(f'"{name}" is not a lift in this post ({", ".join(l["name"] for l in lifts)}).')
        names[name.lower()]['reason'] = reason
    for l in lifts:
        if not l['reason']: raise Problem(f'"{l["name"]}" has no reason.')
        if l['reason'][-1] not in '.!?': l['reason'] += '.'
    cta = next((s for s in slides if s['type'] == 'cta'), None)
    if not cta or not cta.get('headline') or not cta.get('body'): raise Problem('the post has no [cta] headline and body, so there is no ending.')
    if not any(l['kept'] for l in lifts) or all(l['kept'] for l in lifts): raise Problem(f'a {fmt} Reel needs at least 1 deleted and 1 kept lift.')
    if fmt == 'swipe':
        if not 3 <= len(lifts) <= 8: raise Problem(f'a swipe Reel takes 3 to 8 lifts, this post has {len(lifts)}.')
        if sum(l['kept'] for l in lifts) > 4: raise Problem('a swipe Reel takes at most 4 kept lifts.')
        lifts = swipe_order(lifts)
    if k.get('order'):
        want = [x.strip().lower() for x in k['order'].split(',')]
        if sorted(want) != sorted(names): raise Problem('order must name every lift in the post once.')
        lifts = [names[x] for x in want]
        if fmt == 'swipe' and not lifts[-1]['kept']: raise Problem('the last card in a swipe Reel is the fake-out, so it has to be a kept lift.')
    spec = {'format': fmt, **{x: k[x] for x in NEEDS[fmt] if x != 'done'}, 'stamps': {'deleted': 'DELETED', 'kept': 'KEPT'}, 'lifts': lifts,
            'end': {'headline': cta['headline'], 'body': cta['body'], 'pill': k.get('pill') or cta.get('action', ''), 'done': k['done'],
                    'image': k.get('end-image') or (cta['images'] + [''])[0]}}
    if not spec['end']['pill']: raise Problem('the end button has no words: add "pill:" or an action in the [cta].')
    said = ' '.join(re.findall(r'"(?:[^"\\]|\\.)*"', json.dumps([v for x, v in spec.items() if x != 'format'], ensure_ascii=False)))
    if re.search(r'\bcuts?\b', re.sub(r'"image": "[^"]*"', '', said), re.I): raise Problem('the word "Cut" can\'t be on screen.')
    for im in [l['image'] for l in lifts] + [spec['end']['image']]:
        if old.IMG(im) is None: raise Problem(f'no picture called "{im}" in library/.')
    return spec


def spec_hash(spec, extra=''):
    pics = [l['image'] for l in spec['lifts']] + [spec['end']['image']]
    code = [sha(open(os.path.join(HERE, f), 'rb').read()) for f in CODE + [spec['format'] + '.js']]
    return sha(json.dumps([spec, code, [sha(open(old.LIBRARY[old.lib_key(p)], 'rb').read()) for p in pics], extra], sort_keys=True))


def node(*a, **kw):
    env = dict(os.environ)
    if 'NODE_PATH' not in env: env['NODE_PATH'] = os.pathsep.join([os.path.join(ROOT, 'node_modules'), subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()])
    r = subprocess.run(['node', os.path.join(HERE, 'film.js'), *a], env=env, stdout=subprocess.PIPE, text=True, **kw)
    if r.returncode: raise RuntimeError('film.js failed')
    return r.stdout


def page(spec, tmp):
    """A folder with the page, its data and trimmed pictures."""
    for f in ['page.html', 'engine.js', 'base.css', 'it.woff2', 'grain.png', spec['format'] + '.js']: shutil.copy(os.path.join(HERE, f), tmp)
    seen = {}
    def pic(name):
        key = old.lib_key(name)
        if key not in seen:
            im = Image.open(old.LIBRARY[key]).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 12)).getbbox())
            im.thumbnail((1000, 1200)); seen[key] = (f'p{len(seen)}.png', im.width / im.height); im.save(os.path.join(tmp, seen[key][0]))
        return seen[key]
    spec = json.loads(json.dumps(spec))
    for l in spec['lifts']: l['img'] = pic(l['image'])[0]
    e = spec['end']; e['img'], shape = pic(e['image']); e['wide'] = shape > .7
    with open(os.path.join(tmp, 'spec.js'), 'w', encoding='utf-8') as f: f.write('window.SPEC=' + json.dumps(spec, ensure_ascii=False))


def make(spec, out, stills=None):
    """reel-final.mp4, cover.jpg and reel-plan.json into out/. stills: only PNGs at these times (previews). Returns the plan."""
    os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='reel-') as tmp:
        page(spec, tmp); plan = json.loads(node(tmp, 'plan'))
        plan['spec'] = spec
        if stills: node(tmp, 'still', stills, os.path.join(out, 'still-')); return plan
        node(tmp, 'still', 'cover', os.path.join(tmp, 'c-')); sound.make(plan, os.path.join(tmp, 'a.wav')); node(tmp, 'film', os.path.join(tmp, 'v.mp4'))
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
                if plan['seconds'] > MAX_SECONDS: warn.append(f"Reel: {plan['seconds']:.1f} s is over {MAX_SECONDS} s. Use shorter reasons or fewer lifts.")
                m.update(finalVideo=url('reel-final.mp4'), finalSeconds=round(plan['seconds'], 1), finalVoiced=False, cover=url('cover.jpg'), reelFormat=spec['format'], formatHash=h, formatWarnings=warn)
                m['reelWarnings'] += warn; print(f"{tag}: {spec['format']} Reel {plan['seconds']:.1f}s" + ''.join(f'\n  {w}' for w in warn))
            except Problem as e: m['reelWarnings'].append(f'Reel: {e}'); print(f'ERROR {tag}: {e}'); bad += 1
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
        print(f"{plan['spec']['format']} {plan['seconds']:.1f}s, {len(plan['spec']['lifts'])} lifts, squeeze {plan['squeeze']}", *plan['warnings'], sep='\n  ')
    else: sys.exit(1 if main([re.sub(r'\.(txt|reels\.md)$', '', os.path.basename(x)) for x in a]) else 0)
