#!/usr/bin/env python3
"""reel-review: scores a FINISHED new-format Reel out of 100 from its real frames and sound. 90+ passes, exit code 1 if any Reel fails.

    python3 scripts/formats/review.py <monday> [WED THU ...]        the Reels in output/<monday>/
    python3 scripts/formats/review.py --file <folder> [<week.txt> <reels.md> <DAY>]   any folder with reel-final.mp4 + reel-plan.json

It reads the text in the video itself (OCR, 6 frames a second), measures the change between frames, and finds the hits in the audio.
The plan next to the video only says which words, cuts and voice lines to look for. The post's words come from the week file.
Needs: pip install rapidocr-onnxruntime pyspellchecker pillow numpy; ffmpeg. Writes nothing. --json prints the result as JSON.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from difflib import SequenceMatcher
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import build

PASS, FPS, STEP, SR = 90, 30, 5, 48000          # OCR every 5th frame
SAFE = (70, 210, 970, 1530)                     # x 80-960, y 220-1520, plus 10 px because OCR boxes are loose
WORTH = {'loop': 15, 'frame 1': 15, 'reading time': 25, 'sound': 15, 'length': 10, 'safe zone': 10, 'ending': 10}
GYM = '''abs db delts delt lat lats pec pecs quads quad glutes glute hamstrings hamstring calf calves triceps tricep biceps bicep reps rep lb lbs pushdown pulldown pushdowns
pulldowns pushup pushups pullup pullups kickback kickbacks deadlift deadlifts crossover dumbbell dumbbells barbell barbells rdl hypertrophy repexplains jan feb mar apr jun jul aug
sep sept oct nov dec dips curl curls bayesian romanian zottman crunches tibialis soleus rhomboids traps preworkout creatine cardio bodyweight bro ppl monohydrate schoenfeld screenshot hcl micronized
brachialis brachii maeo pre bcaas malate fda rir amrap supersets superset warmup warmups'''.split()

def ff(f, vf, w, h, pix='rgb24'):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', vf, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', pix, '-'], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)

_ocr = None
def read(frame):
    """[(x0, y0, x1, y1, text, confidence)] in 1080x1920 pixels, top to bottom."""
    global _ocr
    if _ocr is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr = RapidOCR(intra_op_num_threads=1, inter_op_num_threads=1)
    out = []
    for b, text, conf in _ocr(frame)[0] or []:
        x, y = [p[0]*1.5 for p in b], [p[1]*1.5 for p in b]; out.append((min(x), min(y), max(x), max(y), text, float(conf)))
    return sorted(out, key=lambda o: (round((o[1] + o[3])/80), o[0]))

def ink(frame, o):
    """The letters' own edges: the reader's boxes are up to 25 px too big. Coordinates are 1080 x 1920, the frame is 720 x 1280."""
    x0, y0, x1, y1 = [max(0, int(v/1.5)) for v in o[:4]]; g = frame[y0:y1+1, x0:x1+1].astype(np.int16).mean(2)
    if min(g.shape) < 4: return o[:4]
    e = np.abs(np.diff(g, axis=1))[:-1] + np.abs(np.diff(g, axis=0))[:, :-1] > 60; r, c = np.flatnonzero(e.sum(1) > 1), np.flatnonzero(e.sum(0) > 1)
    return [(x0 + c[0])*1.5, (y0 + r[0])*1.5, (x0 + c[-1] + 1)*1.5, (y0 + r[-1] + 1)*1.5] if len(r) and len(c) else o[:4]

def norm(s):
    s = re.sub(r'[^a-z0-9]', '', build.old.clean(str(s)).replace('**', '').lower())
    return s.translate(str.maketrans('il|o', '1110'))
def shown(want, text):
    """How much of `want` is in the text on screen, in order (0..1)."""
    w = norm(want)
    if not w: return 1.0
    t = text
    if w in t: return 1.0
    return sum(b.size for b in SequenceMatcher(None, w, t, autojunk=False).get_matching_blocks() if b.size >= min(3, len(w)))/len(w)

def onsets(f):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE).stdout, np.float32)
    if not len(a): return a, np.array([])
    h = 240; e = np.sqrt(np.convolve(a**2, np.ones(h)/h, 'same'))[::h]; r = np.diff(e, prepend=0); lim = max(.008, .06*r.max())
    return a, np.array([i*h/SR for i in range(2, len(r) - 2) if r[i] == r[i-2:i+3].max() and r[i] > lim])


def review(folder, spec=None):
    f = os.path.join(folder, 'reel-final.mp4'); plan = json.load(open(os.path.join(folder, 'reel-plan.json'))); made = plan['spec']; spec = spec or made
    probs = []   # (check, points lost, seconds, sentence, must)
    def bad(check, pts, t, text, must=False): probs.append((check, pts, round(float(t), 1), text, must))

    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', f], stdout=subprocess.PIPE, check=True).stdout)['streams']
    v = next(s for s in info if s['codec_type'] == 'video')
    small = ff(f, 'scale=270:480', 270, 480).astype(np.int16); n = len(small); dur = n/FPS
    d = np.array([np.abs(small[i+1] - small[i]).mean() for i in range(n-1)])   # d[i] = change from frame i to i+1

    # made from today's words?
    if json.dumps(spec, sort_keys=True) != json.dumps(made, sort_keys=True): bad('ending', 0, 0, 'The post changed after this Reel was made. Render it again.', True)

    # length and format
    if dur > 25: bad('length', 10, 25, f'{dur:.1f} s long, the limit is 25 s.', True)
    if (v['width'], v['height'], v['r_frame_rate']) != (1080, 1920, '30/1'): bad('length', 10, 0, f"{v['width']}x{v['height']} at {v['r_frame_rate']}, must be 1080x1920 at 30 fps.", True)

    # loop: the change from the last frame to the first, next to the normal changes around it
    seam, near = float(np.abs(small[0] - small[-1]).mean()), float(max(d[-1], d[0]))
    if seam > 2*near: bad('loop', 15, dur, f'The loop jumps: the last frame to the first changes {seam:.1f}, the frames around it {near:.1f}.', True)
    elif seam > 1.3*near: bad('loop', 6, dur, f'The loop is a bit rough: {seam:.1f} against {near:.1f} around it.')

    # read the video
    big = ff(f, f'select=not(mod(n\\,{STEP})),scale=720:1280', 720, 1280, 'bgr24'); same = [i > 0 and np.array_equal(big[i], big[i-1]) for i in range(len(big))]
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex: got = iter(list(ex.map(read, [big[i] for i in range(len(big)) if not same[i]], chunksize=6)))
    seen = []
    for i in range(len(big)): seen.append(seen[-1] if same[i] else next(got))
    text = [''.join(norm(o[4]) for o in s) for s in seen]; at = lambda i: i*STEP/FPS; dt = STEP/FPS

    # frame 1: already moving, hook readable
    if d[0] < .15: bad('frame 1', 7, 0, f'Frame 1 is standing still (change {d[0]:.2f}).', True)
    hook = plan['reads'][0]['text']
    if shown(hook, text[0]) < .8: bad('frame 1', 12, 0, f'The hook can\'t be read on frame 1: "{hook}".', True)

    # reading time: how long is each line really on screen?
    lines = []
    for r in plan['reads']:
        lo, hi = max(0, int((r['from'] - .6)/dt)), min(len(text) - 1, int((r['to'] + .6)/dt) + 1); run = best = 0; first = None
        for i in range(lo, hi + 1):
            run = run + 1 if shown(r['text'], text[i]) >= .8 else 0
            if run > best: best = run; first = i - run + 1
        w = build.count(r['text']); gone = r['what'] == 'deleted'; must = gone or r['what'] == 'hook'
        need = max(.3 + .14*w, 1.0 if gone else 0); up = best*dt; lines.append({'text': r['text'], 'seconds': round(up, 2), 'need': round(need, 2)})
        if not best: bad('reading time', 15 if must else 8, r['from'], f'Never readable: "{r["text"]}".', must)
        elif up + dt < need: bad('reading time', 11 if must else 4, at(first), f'Only up {up:.1f} s, needs {need:.1f} s: "{r["text"]}".', must)
    for l in spec['lifts']:
        if not l['kept'] and not any(r['what'] == 'deleted' and r['lift'] == l['name'] for r in plan['reads']): bad('reading time', 15, 0, f'{l["name"]} is deleted with no reason on screen.', True)

    # the picking games: every name must be readable during the countdown (the circle once sat on one)
    if spec['format'].startswith('pick-'):
        for l in spec['lifts']:
            if max(shown(l['name'], text[i]) for i in range(len(text)) if 1.3 < at(i) < 4.1) < .95: bad('safe zone', 10, 1.2, f'"{l["name"]}" is covered while people pick.', True)

    # sound: a hit on every cut, and a real change in the picture there
    a, on = onsets(f)
    if not len(on): bad('sound', 15, 0, 'No sound.', True)
    else:
        for c in [0] + plan['cuts']:
            off = float(on[np.abs(on - c).argmin()] - c); k = int(c*FPS)
            if abs(off) > .085: bad('sound', 5, c, f'The nearest sound is {abs(off)*1000:.0f} ms {"late" if off > 0 else "early"}.', abs(off) > .2)
            if c and d[max(0, k-5):k+6].max() < .8: bad('sound', 3, c, 'A hit with nothing changing in the picture.')
        for k in range(3, n - 4):   # scene changes nobody planned a hit for
            if d[k] > 14 and d[k] == d[k-3:k+4].max() and np.abs(on - (k + 1)/FPS).min() > .2 and np.sqrt(np.mean(a[int((k/FPS - .1)*SR):int((k/FPS + .15)*SR)]**2)) < .03: bad('sound', 5, k/FPS, 'The picture changes with no sound.')
        if (np.abs(a) > .999).sum() > 20: bad('sound', 3, np.abs(a).argmax()/SR, 'The sound clips.')
        for x, y in zip(plan.get('voice', []), plan.get('voice', [])[1:]):
            if y['from'] < x['to']: bad('sound', 11, y['from'], f'Voice lines overlap: "{y["text"]}".', True)
        for x in plan.get('voice', []):
            if np.sqrt(np.mean(a[int(x['from']*SR):int(x['to']*SR)]**2)) < .02: bad('sound', 11, x['from'], f'The voice line is missing: "{x["text"]}".', True)
            if x['to'] > dur: bad('sound', 11, x['to'], f'The voice is chopped off: "{x["text"]}".', True)

    # safe zone: text that stays put for 0.7 s must be fully inside
    told = set()
    for i in range(len(seen) - 4):
        for o in seen[i]:
            key = norm(o[4])
            if len(key) < 3 or o[5] < .8 or key in told: continue
            if not all(any(abs(o[0] - q[0]) < 8 and abs(o[1] - q[1]) < 8 and norm(q[4]) == key for q in seen[i+j]) for j in range(1, 5)): continue
            if o[0] < SAFE[0] or o[1] < SAFE[1] or o[2] > SAFE[2] or o[3] > SAFE[3]: o = (*ink(big[i], o), *o[4:])
            side = [s for s, x in zip(('left', 'top', 'right', 'bottom'), (o[0] < SAFE[0], o[1] < SAFE[1], o[2] > SAFE[2], o[3] > SAFE[3])) if x]
            if side: told.add(key); bad('safe zone', 5, at(i), f'"{o[4]}" is too far {" and ".join(side)} (x {o[0]:.0f}-{o[2]:.0f}, y {o[1]:.0f}-{o[3]:.0f}).', True)
    for w in plan['warnings']: bad('safe zone', 11, 0, w, True)

    # ending: the post's locked words, word for word, on the end card
    e = spec['end']; mid = [t for i, t in enumerate(text) if plan['end']['from'] + .9 <= at(i) <= plan['end']['to']]
    for part in ('headline', 'body'):
        if not mid or max(shown(e[part], t) for t in mid) < .95: bad('ending', 10, plan['end']['from'], f'The ending doesn\'t match the post: "{build.flat(e[part].replace("|", " "))}".', True)

    # words: spelling, and never "Cut"
    for x in dict.fromkeys(build.words_in(spec)): 
        for w in misspelt(x): bad('ending', 5, next((r['from'] for r in plan['reads'] if w in r['text']), 0), f'Check the spelling of "{w}" in "{build.flat(x)}".', True)
    for i, s in enumerate(seen):
        if any(re.search(r'\bcuts?\b', o[4], re.I) and o[5] > .8 for o in s): bad('ending', 10, at(i), 'The word "Cut" is on screen.', True); break

    lost = {k: min(v, sum(p[1] for p in probs if p[0] == k)) for k, v in WORTH.items()}; score = 100 - sum(lost.values())
    if any(p[4] for p in probs): score = min(score, 85)   # one broken must-have is enough to fail
    return {'format': spec['format'], 'score': score, 'pass': score >= PASS, 'seconds': round(dur, 1), 'loop': [round(seam, 2), round(near, 2)], 'points': {k: v - lost[k] for k, v in WORTH.items()},
            'problems': [{'at': p[2], 'check': p[0], 'text': p[3], 'must': p[4]} for p in sorted(probs, key=lambda p: (not p[4], p[2]))], 'lines': lines}

_words = None
def misspelt(s):
    global _words
    from spellchecker import SpellChecker
    if _words is None: _words = SpellChecker(); _words.word_frequency.load_words(GYM + [w for k in build.old.LIBRARY for w in re.findall(r'[a-z]+', k)])
    return [w for w in re.findall(r"[A-Za-z][A-Za-z']+", build.flat(s)) if len(w) > 2 and _words.unknown([re.sub(r"'s$", '', w.lower())])]


def show(name, r):
    print(f"\n{'PASS' if r['pass'] else 'FAIL'} {r['score']}/100  {name}  ({r['format']}, {r['seconds']} s)"); print('  ' + ', '.join(f'{k} {v}/{WORTH[k]}' for k, v in r['points'].items()))
    for p in r['problems']: print(f"  {p['at']:>5.1f} s  {'MUST FIX ' if p['must'] else ''}{p['check']}: {p['text']}")

def main(a):
    js = '--json' in a; a = [x for x in a if x != '--json']; res = {}
    if a[:1] == ['--file']:
        spec = None
        if len(a) >= 5:
            post = next(p for p in build.old.split_week(open(a[2], encoding='utf-8').read()) if p['day'] == a[4].upper()); spec = json.loads(json.dumps(build.make_spec(post, build.reel_entries(a[3])[(post['day'], post['slug'])])))
        res[os.path.basename(os.path.normpath(a[1]))] = review(a[1], spec)
    else:
        week, days = a[0], [x.upper() for x in a[1:]]; entries = build.reel_entries(os.path.join(ROOT, 'weeks', week + '.reels.md'))
        done = set()
        for post in build.old.split_week(open(os.path.join(ROOT, 'weeks', week + '.txt'), encoding='utf-8').read()):
            key = (post['day'], post['slug'])
            if key[0] in done: continue   # the day's 2nd post is TikTok only: no Reel to review
            done.add(key[0])
            if key not in entries or (days and key[0] not in days): continue
            folder = os.path.join(ROOT, 'output', week, f'{key[0].lower()}-{key[1]}'); name = f'{week} {key[0]} {key[1]}'
            try:
                spec = json.loads(json.dumps(build.make_spec(post, entries[key])))
                if not os.path.exists(os.path.join(folder, 'reel-plan.json')): raise build.Problem('the new Reel is not rendered yet. Run build.py first.')
                res[name] = review(folder, spec)
            except build.Problem as e: res[name] = {'format': entries[key]['keys'].get('format', '?'), 'score': 0, 'pass': False, 'seconds': 0, 'points': {}, 'problems': [{'at': 0, 'check': 'build', 'text': str(e), 'must': True}], 'lines': []}
        if not res: print('No new-format Reels to review.')
    if js: print(json.dumps(res, ensure_ascii=False, indent=1))
    else:
        for k, r in res.items(): show(k, r)
    return 0 if all(r['pass'] for r in res.values()) else 1

if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
