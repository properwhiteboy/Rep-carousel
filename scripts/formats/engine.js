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

// ---------- one line under the hook that changes (reasons, questions): one line if it fits, else its `short` text, else two balanced lines ----------
const lineInit=(id,list,max,h)=>list.forEach(x=>{const e=$(id);e.innerHTML=esc(plain(x.text));st(e,{whiteSpace:'nowrap',width:'1040px',left:0});let z=max;e.style.fontSize=z+'px';while(z>48&&inkW(e)>SAFE_W)e.style.fontSize=--z+'px';
 if(inkW(e)>SAFE_W&&x.short){PLAN.reads.forEach(r=>{if(r.text==x.text)r.text=x.short});x.text=x.short;x.short=0;return lineInit(id,[x],max,h)}
 if(inkW(e)>SAFE_W){x.wrap=1;st(e,{whiteSpace:'normal',width:SAFE_W+'px',left:(1040-SAFE_W)/2+'px',textWrap:'balance'});z=58;e.style.fontSize=z+'px';while(z>42&&e.scrollHeight>h)e.style.fontSize=--z+'px';if(e.scrollHeight>h+2)WARN.push(`Text too long for the frame: "${x.text}"`)}x.size=z});
const lineShow=(id,list,t,out)=>{const x=list.filter(x=>t>=x.u).at(-1)||list[0],e=$(id);if(e.X!==x){e.X=x;e.innerHTML=esc(plain(x.text))}const k=eo(P(t,Math.max(x.u,-.6),.4));st(e,{fontSize:x.size+'px',whiteSpace:x.wrap?'normal':'nowrap',width:(x.wrap?SAFE_W:1040)+'px',left:(x.wrap?(1040-SAFE_W)/2:0)+'px',textWrap:'balance',opacity:k*(1-P(t,out,.2)),transform:`translateY(${(1-k)*40}px) scale(${1+.05*Math.exp(-Math.max(0,t-x.u)*8)*(x.u>0)})`})};

// ---------- tiles that get sliced (pick-one, pick-two) ----------
const BOARD=n=>{const r=Math.ceil(n/2),[h,gap,top]=r<=2?[402,24,536]:r==3?[290,20,492]:[216,16,496];return {w:416,h,top,ang:r<=2?-17:r==3?-13:-10,mid:top+(r*h+(r-1)*gap)/2,
 at:i=>[n%2&&i==n-1?520:300+(i%2)*440,top+(i>>1)*(h+gap)+h/2]}};
const clip2=c=>`polygon(${c?'-20% 66%,120% 34%,120% 130%,-20% 130%':'-20% -20%,120% -20%,120% 34%,-20% 66%'})`;
const tiles=(id,X,B,letters)=>{const {w,h}=B,big=h>350,small=h<250,half=(x,i,c)=>`<div class=f style="clip-path:${clip2(c)}"><div class=card style="inset:0;border-radius:${small?52:big?72:64}px;box-shadow:none"><img src="${x.img}" style="left:${big?34:52}px;top:${big?54:small?14:20}px;width:${big?348:312}px;height:${big?244:small?132:190}px">${letters?`<div class=abs style="${i%2?'right':'left'}:${big?26:20}px;top:${big?24:18}px;width:${big?66:54}px;height:${big?66:54}px;border-radius:50%;background:#2b2927;color:#fff;font-size:${big?40:33}px;line-height:${big?66:54}px;text-align:center;letter-spacing:0">${x.letter}</div>`:''}<div class="abs tl${i}" id=tl${i}${c} style="left:0;right:0;bottom:${big?28:small?12:18}px;text-align:center;letter-spacing:-.035em;white-space:nowrap">${esc(x.name)}</div></div></div>`;
 $(id).innerHTML=X.map((x,i)=>`<div class=abs id=c${i} style="left:0;top:0;width:${w}px;height:${h}px">${half(x,i,0)+half(x,i,1)}${LINE('l'+i,h/2-6,900,-242)}<div class=pill id=p${i} style="left:58px;top:${h/2-42}px;width:300px;height:84px;line-height:82px;font-size:48px;background:#1c1a18;color:#FFF6EA;box-shadow:0 14px 30px #0007,inset 0 0 0 3px #ffffff2e">${esc(SPEC.stamps.deleted)}</div></div>`).join('');
 X.forEach((_,i)=>[0,1].forEach(c=>fit(`tl${i}${c}`,big?40:44,28,w-44)));
 // with 2 or 4 rows the countdown sits on the names of the row above it: when one is long, move it down onto the pictures
 const r=Math.ceil(X.length/2),k=r-2;if(r%2==0&&$('tm')&&[k,k+1].some(i=>inkW($(`tl${i}0`))>250)){const y=B.at(r)[1]-h/2+82;['tm','tn'].forEach(e=>st(e,{top:y-130+'px'}))}};
// h = seconds since this tile was sliced (negative = still whole)
const slice=(i,h,ang,cx,cy,w,hh,opacity,tf)=>{const e=$('c'+i),o=h>0?eo(cl(h/.4)):0,v=o*Math.min(1,hh/330),A=e.children[0],B=e.children[1];st(e,{left:cx-w/2+'px',top:cy-hh/2+'px',opacity,transform:tf});
 A.style.clipPath=h>-.02?clip2(0):'none';B.style.visibility=h>-.02?'visible':'hidden';A.style.transform=`translate(${-14*o}px,${-20*v}px) rotate(${-4*v}deg)`;B.style.transform=`translate(${14*o}px,${20*v}px) rotate(${3*v}deg)`;A.style.filter=B.style.filter=o?`grayscale(${.9*o}) brightness(${1-.3*o})`:'';
 cutLine('l'+i,h,ang);const ps=sp(h,.03,.6,22);st('p'+i,{transform:`scale(${ps})`,opacity:cl(ps*3)});return h>0&&h<.5?Math.exp(-h*13):0};
const shake=(id,t,sh)=>st(id,{transform:`translate(${Math.sin(t*90)*10*sh}px,${Math.cos(t*76)*12*sh}px)`});
// the 3-second countdown, u 1.2 to 4.2
const TIMER=y=>`<svg id=tm class=abs style="left:390px;top:${y-130}px" width=260 height=260><circle cx=130 cy=130 r=122 fill=#191715 /><circle cx=130 cy=130 r=100 fill=none stroke=#ffffff22 stroke-width=20 /><circle id=tc cx=130 cy=130 r=100 fill=none stroke=#F58A2E stroke-width=20 stroke-linecap=round pathLength=1 stroke-dasharray="1 2" transform="rotate(-90 130 130)"/></svg><div id=tn class="abs lt" style="left:390px;top:${y-130}px;width:260px;line-height:254px;text-align:center;font-size:140px;font-weight:800"></div>`;
const timer=t=>{const c=t-1.2,n=3-Math.floor(cl(c,0,2.999)),ts=.64*sp(t,.75,.6,17)*(1-ei(P(t,4.2,.22))),b=Math.exp(-(cl(c,0,3)%1)*10)*(c>0&&c<3);st('tm',{transform:`scale(${ts*(1+.1*b)})`});st('tc',{strokeDashoffset:cl(c/3)});$('tn').textContent=n;st('tn',{transform:`scale(${ts*(1+.35*b)})`})};
const TIMER_SOUNDS=[0,1,2].flatMap(i=>[['tick',1.2+i,.9,900],['tick',1.7+i,.45,700]]).concat([['ding',4.2,.3]]);

// ---------- end card: the post's locked ending ([cta] headline + body), word for word ----------
function endInit(){const o=SPEC.end;document.body.insertAdjacentHTML('beforeend',`<div class=s id=end style="z-index:20"><div id=disc class=abs style="left:190px;top:740px;width:660px;height:660px;border-radius:50%;background:linear-gradient(170deg,#FFC58C,#F2A65A 55%,#E8781E);box-shadow:0 60px 120px #e8781e55"></div>
<div id=sh class=abs style="left:300px;top:1330px;width:440px;height:60px;border-radius:50%;background:radial-gradient(closest-side,#5a260088,transparent)"></div>
<img id=rep class=abs src="${o.img}" style="height:${o.wide?590:690}px;top:${o.wide?776:676}px;left:120px;width:800px;object-fit:contain;filter:drop-shadow(0 20px 24px #5a260055)">
<div class=h id=e1 style="top:226px;color:#2b2927;white-space:nowrap"></div><div class=h id=e2 style="font-weight:700;color:#4a4540;line-height:1.22;white-space:nowrap"></div>
<div id=pill class=pill style="left:150px;width:740px;top:1385px;height:124px;line-height:122px;font-size:54px;font-weight:700;letter-spacing:-.02em;color:#fff"></div>
<div id=tap class=abs style="left:740px;top:1388px;width:130px;height:130px;border-radius:50%;background:#ffffff66;border:5px solid #fff"></div></div>`);
 // The headline's own break stays when it ends a sentence; otherwise use the break that allows the biggest type (its own break wins unless that costs over 20%).
 const own=o.headline.split(/\s*\|\s*/),ws=o.headline.replace(/\s*\|\s*/g,' ').split(/\s+/),opts=own.length>1&&/[.!?:]\**$/.test(own[0])?[o.headline]:[o.headline,...ws.slice(1).map((_,i)=>reBreak(ws,i+1))];
 let best=null;for(const h of opts){words('e1',h);st('e1',{fontSize:'100px'});const s=Math.min(118,100*SAFE_W/inkW($('e1')))*(own.length>1&&h==o.headline?1.25:1);if(!best||s>best[0]+.5)best=[s,h]}
 words('e1',best[1]);const s=fit('e1',Math.min(118,Math.floor(best[0])),56),bottom=226+$('e1').scrollHeight;st('e2',{top:bottom+24+'px'});words('e2',o.body);fit('e2',58,44);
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
// Voice (reel-voice: on). A plan's `say` lists what REP says: {u, until, text, alt, lvl}. SPEC.say has the seconds each text takes.
// A line that needs longer than its window stretches the still moment inside it, so nothing is rushed and no two lines overlap.
// Too long in total? First the lines with lvl 1 use their shorter `alt` (the lift's name is on screen), then lvl 2 (the ending).
const GAP=.12,lineOf=(x,lvl)=>plain(lvl>=(x.lvl||1)&&x.alt!=null?x.alt:x.text);
const endLine=()=>{const h=plain(SPEC.end.headline),b=plain(SPEC.end.body),dot=s=>/[.!?]"?$/.test(s)?s:s+'.';return {u:PLAN.E+.2,text:dot(h)+' '+dot(b),alt:dot(h),lvl:2}};
function voice(lvl){const L=PLAN.say.concat([endLine()]).map(x=>({...x,text:lineOf(x,lvl)})).filter(x=>x.text),out=[];
 for(const x of L){const from=Math.max(.15,M(x.u)+.03,out.length?out.at(-1).to+GAP:0),d=SPEC.say[x.text],end=x.until==null,lim=end?total(PLAN)-LOOP:M(x.until),short=from+d+GAP-lim;
  if(short>0){const top=end?PLAN.E+PLAN.tap-.6:x.until,h=end?null:PLAN.holds.filter(h=>h[0]>=x.u-.05&&h[0]+h[1]<=top).at(-1);
   if(h)h[2]+=short;else{PLAN.holds.push([top-.1,.06,short]);PLAN.holds.sort((a,b)=>a[0]-b[0])}}
  out.push({text:x.text,from:+from.toFixed(3),to:+(from+d).toFixed(3)})}
 return out}
window.boot=async()=>{await document.fonts.load('800 60px T');await Promise.all([...document.images].map(i=>i.decode()));
 let c,lvl=0,say=[];fit:for(;;lvl++){for(c=0;;c+=.1){PLAN=build(SPEC,Math.min(1,c));if(SPEC.say)say=voice(lvl);if(total(PLAN)<=MAX)break fit;if(c>=1)break}if(!SPEC.say||lvl==2)break}
 const lines=SPEC.voice?[...new Set([0,1,2].flatMap(v=>PLAN.say.concat([endLine()]).map(x=>lineOf(x,v))))].filter(Boolean):[];
 showAll(()=>{setup(SPEC);endInit()});await Promise.all([...document.images].map(i=>i.decode()));
 NF=Math.round(total(PLAN)*30);DUR=NF/30;
 const t=u=>+M(u).toFixed(3);
 return {frames:NF,seconds:DUR,squeeze:+Math.min(1,c).toFixed(1),warnings:WARN,cover:t(PLAN.cover),loop:LOOP,lines,voice:say,
  sounds:PLAN.sounds.concat(endSounds(PLAN.E,PLAN.tap)).map(([k,u,g,a])=>[k,t(u),g,a??null]),
  cuts:PLAN.cuts.concat([PLAN.E+.02]).map(t),reads:PLAN.reads.map(r=>({...r,from:t(r.from),to:t(r.to)})),
  end:{from:t(PLAN.E),to:+(DUR-LOOP).toFixed(3),text:SPEC.end.text}}};
