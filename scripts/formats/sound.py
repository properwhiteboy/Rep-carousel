"""Sound for a Reel: every hit is made from scratch (no samples, no licences) and placed at the times in the plan,
so it lands on the picture. make(plan, out.wav, voice): voice = [(seconds, 48 kHz samples)], the effects step back under it."""
import wave
import numpy as np

SR = 48000
rng = np.random.default_rng(4)
def tt(d): return np.arange(int(SR * d)) / SR
def pop(f=520): t = tt(.12); return np.sin(2*np.pi*(f*t + f*2.2*t*t)) * np.exp(-t*38)
def thud(_=0):
    t = tt(.4); n = rng.normal(size=len(t))
    return np.sin(2*np.pi*(52*t + 4.5*(1-np.exp(-t*34)))) * np.exp(-t*11) + .35*n*np.exp(-t*75) + .10*np.sign(np.sin(2*np.pi*130*t))*np.exp(-t*16)
def ding(_=0): t = tt(.5); return np.where(t < .09, np.sin(2*np.pi*660*t), np.sin(2*np.pi*990*t)) * np.exp(-t*7)
def whoosh(d=.36, lo=300, hi=3200):
    n = int((d or .36)*SR); x = rng.normal(size=n); y = np.zeros(n); l = b = 0.
    for i in range(n):
        p = i/n; f = 2*np.sin(np.pi*(lo + (hi-lo)*np.sin(np.pi*p))/SR); h = x[i]-l-.7*b; b += f*h; l += f*b; y[i] = b
    return y*np.sin(np.pi*np.arange(n)/n)**2/np.abs(y).max()
def key(_=0): t = tt(.03); return rng.normal(size=len(t))*np.exp(-t*220)
def slice_(_=0):
    t = tt(.45); hp = np.diff(rng.normal(size=len(t)), prepend=0)
    return .55*hp*np.exp(-t*26) + .25*np.sin(2*np.pi*(3400*t-2600*t*t))*np.exp(-t*20)
def tick(f=1500): t = tt(.06); return np.sin(2*np.pi*f*t)*np.exp(-t*90) + .4*rng.normal(size=len(t))*np.exp(-t*300)
def buzz(_=0): t = tt(.22); return .5*np.sign(np.sin(2*np.pi*150*t))*np.sin(np.pi*t/.22)*(np.sin(2*np.pi*24*t) > -.3)
def tri(_=0): t = tt(.35); return np.where(t < .07, np.sin(2*np.pi*880*t), np.sin(2*np.pi*1175*t))*np.exp(-t*11)
def riser(d=1.): t = tt(d); return np.sin(2*np.pi*(90*t + 140*t**3/d/d))*(t/d)**2
def hit(_=0): a = thud(); k = tick(1900); a[:len(k)] += .45*k; return a      # the hit on a cut
KINDS = dict(pop=pop, thud=thud, ding=ding, whoosh=whoosh, key=key, slice=slice_, tick=tick, buzz=buzz, tri=tri, riser=riser, hit=hit)

def make(plan, out, voice=()):
    global rng
    rng = np.random.default_rng(4)
    n = round(plan['seconds']*SR); T = np.zeros(n + SR)
    def put(a, at, g):
        i = int(round(at*SR))
        if i < 0: a = a[-i:]; i = 0
        a = a[:max(0, len(T)-i)]; T[i:i+len(a)] += a*g
    for kind, at, g, arg in plan['sounds']: put(KINDS[kind](arg) if arg is not None else KINDS[kind](), at, g)
    # the loop: a whoosh that ends on the hit at 0
    put(whoosh(.52), n/SR-.5, .6); put(tick(1900), 0, .5); put(thud(), 0, .75); put(pop(520), 0, .3)
    x = np.tanh(T[:n]*1.1); x *= .7/np.abs(x).max()
    if voice:
        V = np.zeros(n + SR); talk = np.zeros(n + SR)
        for at, a in voice: i = int(round(at*SR)); V[i:i+len(a)] += a; talk[max(0, i-2400):i+len(a)+2400] = 1
        soft = np.convolve(talk, np.ones(4800)/4800, 'same')[:n]   # 0.1 s fades
        x = x*(.8 - .42*soft) + V[:n]; x *= .89/max(.89, np.abs(x).max())
    x[-480:] *= np.linspace(1, 0, 480)
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
