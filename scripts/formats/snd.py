import numpy as np,wave
SR=48000;T=np.zeros(20*SR);rng=np.random.default_rng(4)
tt=lambda d:np.arange(int(SR*d))/SR
def put(a,at,g=1):
    i=int(at*SR);T[i:i+len(a)]+=a*g
def pop(f): t=tt(.12);return np.sin(2*np.pi*(f*t+f*2.2*t*t))*np.exp(-t*38)
def thud(): 
    t=tt(.4);n=rng.normal(size=len(t));return np.sin(2*np.pi*(52*t+4.5*(1-np.exp(-t*34))))*np.exp(-t*11)+.35*n*np.exp(-t*75)+.10*np.sign(np.sin(2*np.pi*130*t))*np.exp(-t*16)
def ding(): t=tt(.5);return np.where(t<.09,np.sin(2*np.pi*660*t),np.sin(2*np.pi*990*t))*np.exp(-t*7)
def whoosh(d=.36,lo=300,hi=3200):
    n=int(d*SR);x=rng.normal(size=n);y=np.zeros(n);l=b=0.
    for i in range(n):
        p=i/n;f=2*np.sin(np.pi*(lo+(hi-lo)*np.sin(np.pi*p))/SR);h=x[i]-l-.7*b;b+=f*h;l+=f*b;y[i]=b
    return y*np.sin(np.pi*np.arange(n)/n)**2/np.abs(y).max()
def key(): t=tt(.03);return rng.normal(size=len(t))*np.exp(-t*220)

def slice_():
    t=tt(.45);n=rng.normal(size=len(t));hp=np.diff(n,prepend=0);return .55*hp*np.exp(-t*26)+.25*np.sin(2*np.pi*(3400*t-2600*t*t))*np.exp(-t*20)

def tick(f=1500,g=1): t=tt(.06);return g*(np.sin(2*np.pi*f*t)*np.exp(-t*90)+.4*rng.normal(size=len(t))*np.exp(-t*300))
def buzz(): t=tt(.22);return .5*np.sign(np.sin(2*np.pi*150*t))*np.sin(np.pi*t/.22)*(np.sin(2*np.pi*24*t)>-.3)
def tri(): t=tt(.35);return (np.where(t<.07,np.sin(2*np.pi*880*t),np.sin(2*np.pi*1175*t)))*np.exp(-t*11)
def riser(d):
    t=tt(d);return np.sin(2*np.pi*(90*t+140*t**3/d/d))*(t/d)**2

import json,soundfile as sf
PL=json.load(open('plan.json'));VO=[];H=[]
def M(u): return u+sum(x*min(1,max(0,(u-a)/l)) for a,l,x in H)
_put=put
def put(a,u,g=1): _put(a,M(u),g)
def V(name,t): VO.append((name,t))
def endfx(E,tap): put(whoosh(),E-.2,.4);put(thud(),E+.1,.8);put(pop(520),E+.72,.4);put(pop(900),E+tap,.5);put(ding(),E+tap+.02,.4)
def begin(k):
    global H;H=PL[k]['holds'];VO.clear()
def cut(u,g=.5): put(thud(),u,g);put(tick(1900),u,.45*g)
def save(k):
    global T;p=PL[k];dur=p['end']+p['len']+sum(h[2] for h in H);n=round(round(dur*30)/30*SR)
    _put(whoosh(.52),n/SR-.5,.6);_put(tick(1900),0,.5);_put(thud(),0,.75);_put(pop(520),.0,.3)
    x=np.tanh(T[:n]*1.1);x*=.85/np.abs(x).max()
    if VO:
        v=np.zeros(n+SR);last=0
        for nm,t in sorted(VO,key=lambda z:z[1]):
            a,_=sf.read(f'../tts/{k}_{nm}.wav')
            if t<last-.02:print('OVERLAP',k,nm,round(t,2),round(last,2))
            i=int(t*SR);v[i:i+len(a)]+=a;last=t+len(a)/SR
        print(k,'voice ends',round(last,2),'of',round(dur,2));x=x*.32+v[:n]/np.abs(v).max()*.85
    x*=.7/np.abs(x).max();x[-480:]*=np.linspace(1,.0,480)
    w=wave.open(k+'.wav','wb');w.setparams((1,2,SR,0,'NONE',''));w.writeframes((x*32767).astype('<i2').tobytes());T=np.zeros(20*SR+SR*6)
T=np.zeros(26*SR)
begin('wed')
S=[-.35,1.35,2.75,4.15,5.4,6.6];D=[1.0,.75,.75,.7,.65,1.35];K=[0,0,1,0,0,1]
for i in range(5):
    g=S[i]+D[i];put(whoosh(.3),g-.05,.4)
    if K[i]:put(ding(),g+.08,.45)
    else:put(thud(),g+.08,.7)
put(tick(600),7.0,.6);put(thud(),7.32,.35);put(riser(.45),7.35,.4);put(ding(),7.95,.55);put(whoosh(.3),8.0,.4)
put(thud(),8.45,.7);put(ding(),8.65,.4);
for i in range(1,6):cut(S[i]-.05,.32)
for i,u in enumerate((8.57,8.67)):put(pop(420+130*i),u,.35)
put(tick(1500),9.05,.5)
endfx(10.65,2.9);save('wed')
begin('thu')
for i in range(3):put(tick(900),1.2+i,.9);put(tick(700),1.7+i,.45)
put(ding(),4.2,.3)
for h in(4.55,5.3,7.75):put(slice_(),h-.07,.8);put(thud(),h,.95)
put(whoosh(),5.95,.35);seen=0
for k in np.arange(6.5,7.75,1/240):
    p=k-6.5;f=int(3*p+2.3*p*p)
    if f!=seen:seen=f;put(tick(1100+90*f),k,.7)
put(riser(1.2),6.5,.35);put(whoosh(),8.1,.4);put(thud(),8.45,.7);put(ding(),8.5,.5);
cut(4.45,.2);cut(6.45,.4);cut(8.9,.3)
endfx(10.75,2.4);save('thu')
begin('fri')
for at in(.95,2.1,3.3,4.45,5.5,6.45,7.25,7.5,7.75):put(tri(),at,.35);put(buzz(),at,.28)
put(tri(),0,.3);put(riser(1.4),7.0,.4);put(whoosh(.45),8.45,.5);put(tri(),9.0,.5);put(thud(),9.03,.8)
for i in range(15):put(tick(1300-30*i),9.25+.55*(.5-.5*np.cos(np.pi*i/14)),.35)
put(ding(),9.87,.45);put(whoosh(),10.25,.4)
for i in range(5):put(pop(320+70*i),10.6+i*.09,.3)

for at in(.95,2.1,3.3,4.45,5.5,6.45,7.25,7.5,7.75):cut(at,.22+.03*at)
cut(10.42,.6)
endfx(12.7,2.9);save('fri')
begin('sat')
for at,f in [(.5,420),(1.3,620),(2.3,420),(3.2,620),(13.3,620),(14.1,420)]:put(pop(f),at,.5)
for a,b in[(.95,1.0),(2.65,3.1),(12.85,13.2)]:
    for k in np.arange(a,b,(b-a)/(1 if b-a<.1 else 7)):put(key(),k,.16)
for at in[3.75,5.4,9.0,10.78,12.55]:put(whoosh(),at-.02,.4)
put(thud(),4.1,.45)
for i in range(6):put(pop(300+60*i),4.14+i*.07,.26)
for i in range(4):
    h=5.72+i*.88+.38
    if i:put(whoosh(.26),h-.5,.24)
    put(slice_(),h-.07,.8);put(thud(),h,.95)
put(thud(),9.24,.45);put(ding(),9.84,.36);put(ding(),10.04,.36)
for i in range(4):put(pop(420+110*i),11.15+i*.17,.4)
put(ding(),12.08,.5);put(thud(),12.05,.6);
for i in range(1,4):cut(5.72+i*.88,.25)
cut(9.36,.3);cut(9.5,.3);cut(11.0,.4);cut(12.75,.4)
endfx(14.8,2.4);save('sat')
begin('sun')
for i in range(3):put(tick(900),1.2+i,.9);put(tick(700),1.7+i,.45)
for h in(4.55,6.6):put(slice_(),h-.07,.8);put(thud(),h,.95)
put(whoosh(),7.3,.45);put(thud(),7.6,.6);put(ding(),7.65,.4)
for i in range(5):put(pop(320+70*i),7.78+i*.1,.3)
cut(4.45,.2)
endfx(10.4,2.9);save('sun')
