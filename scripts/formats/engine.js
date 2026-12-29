// Shared by every Reel format. A template (swipe.js ...) defines window.build(spec, c) -> plan and window.render(u).
// All words, lifts and pictures come from window.SPEC (written by build.py from the week files). No copy in here.
// Time: `u` is animation time. A plan's holds [u, length, extra seconds] stretch still moments so people can read;
// `T` is real time in the finished video. Picture and sound both go through M(), so they can't drift apart.
const $=q=>document.getElementById(q),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),P=(t,a,d)=>cl((t-a)/d);
const eo=x=>1-Math.pow(1-x,4),ei=x=>x*x*x*x,io=x=>x<.5?8*x*x*x*x:1-Math.pow(-2*x+2,4)/2,ss=x=>x*x*(3-2*x);
const sp=(t,a,z=.62,w=17)=>{t-=a;if(t<=0)return 0;const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))};
const kf=(t,ks)=>{if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<ks[i][0]){const e=ks[i][2]||ss;return ks[i-1][1].map((v,j)=>v+(ks[i][1][j]-v)*e((t-ks[i-1][0])/(ks[i][0]-ks[i-1][0])))}return ks.at(-1)[1]};
const st=(e,o)=>Object.assign((typeof e=='string'?$(e):e).style,o);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const plain=s=>String(s).replace(/\*\*/g,'').replace(/\s*\|\s*/g,' ').trim(),count=s=>plain(s).split(/\s+/).filter(Boolean).length;
const CHECK='<svg width=".8em" height=".8em" viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=3.6 stroke-linecap=round stroke-linejoin=round style="vertical-align:-.06em"><path d="M4 13L10 19L20 6"/></svg>';   // the font has no check mark
const label=s=>esc(s).replace(/✓/g,CHECK);
// "a b | **c d**" -> one animated span per word; " | " breaks the line, ** ** is orange.
const rich=s=>{let on=false;return String(s).split(/\s*\|\s*/).map(l=>l.split(/\s+/).filter(Boolean).map(w=>{const a=w.startsWith('**'),b=/\*\*[^\w]*$/.test(w)&&w.length>2;if(a)on=true;const h=esc(w.replace(/\*\*/g,'')),o=on;if(b)on=false;return `<span class="w${o?' or':''}">${h}</span>`}).join('')).join('<br>')};
const words=(id,s)=>$(id).innerHTML=rich(s);
const rise=(id,t,a,step=.07)=>[...$(id).querySelectorAll('.w')].forEach((e,i)=>{const s=eo(P(t,a+i*step,.5));e.style.opacity=s;e.style.transform=`translateY(${(1-s)*.55}em) scale(${.86+.14*s})`;e.style.filter=s<.97?`blur(${(1-s)*22}px)`:''});

// ---------- fitting: text never leaves x 80-960 ----------
const WARN=[],SAFE_W=870;
const inkW=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width};
const fit=(id,max,min=max*.55,w=SAFE_W,h=1e9)=>{const e=$(id);let s=max;e.style.fontSize=s+'px';while(s>min&&(inkW(e)>w||e.scrollHeight>h+2)){s-=1;e.style.fontSize=s+'px'}if(inkW(e)>w+1||e.scrollHeight>h+2)WARN.push(`Text too long for the frame: "${e.innerText.replace(/\s+/g,' ')}"`);return s};
const showAll=f=>{document.body.classList.add('measure');f();document.body.classList.remove('measure')};   // hidden scenes have no size

// ---------- reading time: seconds a line stays up, fully settled ----------
// c = 0 is comfortable, c = 1 is the shortest allowed (build() raises c only when a post with many lifts would pass MAX).
const READ={base:[.4,.3],word:[.17,.14],name:[.07,.05]},MAX=24.5;
const need=(line,name,c)=>{const m=k=>READ[k][0]+(READ[k][1]-READ[k][0])*c;return m('base')+m('word')*count(line)+m('name')*count(name||'')};
const mix=(a,b,c)=>a+(b-a)*c;

// ---------- backgrounds ----------
document.body.insertAdjacentHTML('afterbegin','<div class=f id=bo></div><div class=f id=bd></div><div class=f id=bl></div>');document.body.insertAdjacentHTML('beforeend','<div class=f id=grain></div>');
const bg=(t,o,d,l)=>{document.body.style.setProperty('--x',50+28*Math.sin(t*.9)+'%');st('bo',{opacity:o});st('bd',{opacity:d});st('bl',{opacity:l})};
const LINE=(id,y,w=1640,x=-300)=>`<div class=abs id=${id} style="left:${x}px;top:${y}px;width:${w}px;height:12px;border-radius:9px;background:linear-gradient(90deg,transparent,#FFB56B 20%,#fff 50%,#FFB56B 80%,transparent);box-shadow:0 0 40px #FF9A3D"></div>`;
const cutLine=(id,h,ang=-17)=>{const lp=cl((h+.07)/.16);st(id,{opacity:lp>0?1-P(h,.06,.2):0,transform:`rotate(${ang}deg) scaleX(${eo(lp)})`})};

// ---------- end card: the post's locked ending ([cta] headline + body), word for word ----------
function endInit(){const o=SPEC.end;document.body.insertAdjacentHTML('beforeend',`<div class=s id=end style="z-index:20"><div id=disc class=abs style="left:190px;top:740px;width:660px;height:660px;border-radius:50%;background:linear-gradient(170deg,#FFC58C,#F2A65A 55%,#E8781E);box-shadow:0 60px 120px #e8781e55"></div>
<div id=sh class=abs style="left:300px;top:1330px;width:440px;height:60px;border-radius:50%;background:radial-gradient(closest-side,#5a260088,transparent)"></div>
<img id=rep class=abs src="${o.img}" style="height:${o.wide?590:690}px;top:${o.wide?776:676}px;left:120px;width:800px;object-fit:contain;filter:drop-shadow(0 20px 24px #5a260055)">
<div class=h id=e1 style="top:226px;color:#2b2927;white-space:nowrap"></div><div class=h id=e2 style="font-weight:700;color:#4a4540;line-height:1.22;white-space:nowrap"></div>
<div id=pill class=pill style="left:150px;width:740px;top:1385px;height:124px;line-height:122px;font-size:54px;font-weight:700;letter-spacing:-.02em;color:#fff"></div>
<div id=tap class=abs style="left:740px;top:1388px;width:130px;height:130px;border-radius:50%;background:#ffffff66;border:5px solid #fff"></div></div>`);
 // The headline's own break stays when it ends a sentence; otherwise use the break that allows the biggest type.
 const own=o.headline.split(/\s*\|\s*/),ws=o.headline.replace(/\s*\|\s*/g,' ').split(/\s+/),opts=own.length>1&&/[.!?:]\**$/.test(own[0])?[o.headline]:[o.headline,...ws.slice(1).map((_,i)=>reBreak(ws,i+1))];
 let best=null;for(const h of opts){words('e1',h);st('e1',{fontSize:'100px'});const s=Math.min(118,100*SAFE_W/inkW($('e1')));if(!best||s>best[0]+.5)best=[s,h]}
 words('e1',best[1]);const s=fit('e1',Math.floor(best[0]),56),bottom=226+$('e1').scrollHeight;st('e2',{top:bottom+24+'px'});words('e2',o.body);fit('e2',58,44);
 if(bottom+24+$('e2').scrollHeight>(o.wide?776:690))WARN.push('End card: the ending is too long, it touches REP.');
 $('pill').innerHTML=label(o.pill);fit('pill',54,36,660);$('pill').innerHTML=label(o.done);fit('pill',parseFloat($('pill').style.fontSize),36,660);o.text=[plain(best[1]),plain(o.body)]}
// **runs** survive a new line break
function reBreak(ws,i){const a=ws.slice(0,i).join(' '),b=ws.slice(i).join(' ');return (a.split('**').length%2?a+' | '+b:a+'** | **'+b)}
function endCard(t,T0){st('end',{display:t>=T0?'block':'none'});if(t<T0)return;t-=T0;const o=SPEC.end;rise('e1',t,.05,.04);rise('e2',t,.4,.03);const d=sp(t,.1,.7,12),s=sp(t,.2,.86,12);st('disc',{transform:`scale(${d})`});st('rep',{transform:`translateY(${(1-s)*900+Math.sin(t*2.6)*4}px)`,opacity:cl(s*4)});st('sh',{opacity:s});
 const T=PLAN.tap,p=sp(t,.7,.65,15),f=t>=T,pr=t>T-.1&&t<T+.08?.95:1;if(o.on!==f){o.on=f;$('pill').innerHTML=label(f?o.done:o.pill)}st('pill',{background:f?'#2b2927':'linear-gradient(#F79340,#E26E12)',boxShadow:f?'0 24px 50px #0004':'0 24px 50px #E8781E77',transform:`scale(${p*pr*(f?1+.06*Math.exp(-(t-T)*9):1)})`});
 const c=eo(P(t,T-.5,.45)),z=P(t,T+.08,.25);st('tap',{opacity:c*(1-z),transform:`translate(${(1-c)*260}px,${(1-c)*420}px) scale(${t>T-.1?.85+z*.6:1})`})}
const endSounds=(E,tap)=>[['whoosh',E-.2,.4],['hit',E+.02,.8],['pop',E+.72,.4,520],['pop',E+tap,.5,900],['ding',E+tap+.02,.4]];

// ---------- time ----------
let PLAN;
const U=T=>{let add=0;for(const [u,l,x] of PLAN.holds){const t0=u+add,L=l+x;if(T<t0)return T-add;if(T<t0+L)return u+(T-t0)*l/L;add+=x}return T-add};
const M=u=>u+PLAN.holds.reduce((a,[h,l,x])=>a+x*cl((u-h)/l),0);
const total=p=>p.E+p.len+p.holds.reduce((a,h)=>a+h[2],0);
// Loop: over the last LOOP seconds the end card swipes up and the opening is already moving underneath (u < 0).
const LOOP=.55;
const frame=(T,u,dur,E)=>{const s=T-dur;if(s<-LOOP){render(u);endCard(u,E);st('end',{background:'none',transform:'none',borderRadius:0,boxShadow:'none'});return}
 render(s);endCard(u,E);const q=ei(P(s,-LOOP,.5)),x=50+28*Math.sin(u*.9);st('end',{background:`radial-gradient(900px 800px at ${x}% 60%,#FFDDB9,transparent),linear-gradient(#FFFCF7,#F7EFE3)`,transform:`translateY(${-2080*q}px) scale(${1-.05*Math.min(1,q*6)})`,borderRadius:Math.min(1,q*20)*90+'px',boxShadow:'0 40px 90px #0006'})};
let DUR,NF;
window.show=T=>{const u=U(T);frame(T,u,DUR,PLAN.E)};
window.still_=T=>PLAN.holds.some(([u,l,x])=>{const u0=U(T-1/60),u1=U(T+1/30);return x>.1&&u0>=u&&u1<=u+l});   // inside a hold: nothing to blur
window.boot=async()=>{await document.fonts.load('800 60px T');await Promise.all([...document.images].map(i=>i.decode()));
 let c=0;for(;;c+=.1){PLAN=build(SPEC,Math.min(1,c));if(total(PLAN)<=MAX||c>=1)break}
 showAll(()=>{setup(SPEC);endInit()});await Promise.all([...document.images].map(i=>i.decode()));
 NF=Math.round(total(PLAN)*30);DUR=NF/30;
 const t=u=>+M(u).toFixed(3);
 return {frames:NF,seconds:DUR,squeeze:+Math.min(1,c).toFixed(1),warnings:WARN,cover:PLAN.cover,loop:LOOP,
  sounds:PLAN.sounds.concat(endSounds(PLAN.E,PLAN.tap)).map(([k,u,g,a])=>[k,t(u),g,a??null]),
  cuts:PLAN.cuts.concat([PLAN.E+.02]).map(t),reads:PLAN.reads.map(r=>({...r,from:t(r.from),to:t(r.to)})),
  end:{from:t(PLAN.E),to:+(DUR-LOOP).toFixed(3),text:SPEC.end.text}}};
