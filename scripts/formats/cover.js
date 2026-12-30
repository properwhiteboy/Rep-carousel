// The Reel's thumbnail (cover.jpg): the post's cover words as big as they go, REP's cover pose popping out over the format's own look.
// Not a frame of the video. Everything sits inside y 250-1670, the 3:4 part Instagram's grid shows. Words and pictures come from SPEC.thumb.
const C=SPEC.thumb,WARN=[],esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'),plain=s=>String(s).replace(/\*\*/g,'').replace(/\s*\|\s*/g,' ').trim();
const add=(h,z=5)=>{const d=document.createElement('div');d.className='f';d.style.zIndex=z;d.innerHTML=h;document.body.append(d);return d};
const width=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width};
const css=document.createElement('style');css.textContent=`.k,.p{position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;font-weight:800;letter-spacing:-.035em}
.p{font-weight:900;letter-spacing:-.036em;word-spacing:.06em;line-height:.86}.bub{position:absolute;border-radius:64px;white-space:nowrap;font-weight:800;box-shadow:0 34px 60px #0006;letter-spacing:-.03em}
.name{position:absolute;left:0;width:100%;text-align:center;white-space:nowrap;font-weight:800;letter-spacing:-.045em}.hero{filter:drop-shadow(0 36px 34px #0007)}`;document.head.append(css);
const ORANGE=['swipe','chat'].includes(SPEC.format);

function headline(){const el=(cls,t,top,size,color)=>{const e=document.createElement('div');e.className=cls;e.textContent=t;Object.assign(e.style,{top:top+'px',fontSize:size+'px',color,zIndex:4});document.body.append(e);return e};
 const k=el('k',C.kicker,262,92,ORANGE?'#fff':'#FFE3C4');let z=92;while(z>54&&width(k)>930)k.style.fontSize=--z+'px';if(width(k)>940)WARN.push('Cover: the first line is too long.');
 // two lines, each as wide as the frame allows; the break that gives the biggest letters wins
 const ws=C.punch.replace(/too many/,'too\u00a0many').split(/ +/);let best=null;for(let i=1;i<Math.max(2,ws.length);i++){const ls=[ws.slice(0,i).join(' '),ws.slice(i).join(' ')].filter(Boolean),ss=ls.map(l=>{const e=el('p',l,0,100,'#000'),s=Math.min(300,100*930/width(e));e.remove();return s});if(!best||Math.min(...ss)>best.m)best={m:Math.min(...ss),ls,ss}}
 let y=262+z*1.12+14;const num=best.ls.findIndex(l=>/\d/.test(l));best.ls.forEach((l,i)=>{const s=best.ss[i],hot=best.ls.length>1&&i!==(num<0?0:num);const e=el('p',l,y,s,ORANGE?(hot?'#231f1c':'#fff'):(hot?'#F58A2E':'#FFF6EA'));e.style.textShadow=ORANGE?'0 10px 30px #7a2f0544':'0 10px 40px #0008';y+=s*.86+4});return y}
const pic=(o,x,y,w,h,more='')=>`<img src="${o.img}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-position:center bottom;${more}">`;
const hero=(top,z=8,w=1000,dx=0)=>add(`<img class=hero src="${C.pose.img}" style="left:${(1080-w)/2+dx}px;top:${top}px;width:${w}px;height:${1650-top}px;object-position:center bottom">`,z);
const stamp=(x,y,s,rot=-9)=>`<div class=pill style="left:${x}px;top:${y}px;font-size:${s}px;line-height:${s*1.62}px;padding:0 ${s*.55}px;background:#1c1a18;color:#FFF6EA;transform:rotate(${rot}deg);box-shadow:0 20px 44px #0008,inset 0 0 0 5px #ffffff38">${esc(SPEC.stamps.deleted)}</div>`;
const poly=c=>`polygon(${c?'-20% 66%,120% 34%,120% 130%,-20% 130%':'-20% -20%,120% -20%,120% 34%,-20% 66%'})`;
const tile=(o,x,y,w,h,{rot=0,dead,badge,name}={})=>{const half=c=>`<div class=f style="${dead?`clip-path:${poly(c)};transform:translate(${c?16:-16}px,${c?22:-22}px) rotate(${c?2.5:-3}deg);filter:grayscale(1) brightness(.78)`:''}"><div class=card style="inset:0;border-radius:64px">${pic(o,w*.07,h*.06,w*.86,h*(name?.72:.88))}${name?`<div class=name style="bottom:${h*.055}px;font-size:${Math.min(64,w*.94/(o.name.length*.5))}px">${esc(o.name)}</div>`:''}</div></div>`;
 return `<div class=abs style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg)">${dead?half(0)+half(1):half(0)}${badge?`<div class=abs style="left:-16px;top:-16px;width:96px;height:96px;border-radius:50%;background:#231f1c;color:#FFF6EA;text-align:center;font-size:58px;line-height:94px;font-weight:800">${badge}</div>`:''}</div>`};
const mystery=(x,y,w,h,rot)=>`<div class=abs style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);border-radius:64px;background:linear-gradient(165deg,#FFB56B,#E26E12);box-shadow:0 40px 80px #0006,inset 0 0 0 5px #ffffff55;color:#fff;text-align:center;font-weight:900;font-size:${h*.72}px;line-height:${h*.97}px">?</div>`;

const LOOK={
 swipe(y){const t=Math.max(y+50,800),h=1560-t;add(`<div class=card style="left:210px;top:${t+30}px;width:700px;height:${h-30}px;border-radius:80px;transform:rotate(8deg);opacity:.55"></div><div class=card style="left:170px;top:${t}px;width:740px;height:${h}px;border-radius:80px;transform:rotate(-5deg)"></div>`);
  hero(t-30,8,960);const b=(x,c,s,p)=>`<div class=abs style="left:${x}px;top:${1650-s}px;width:${s}px;height:${s}px;border-radius:50%;background:${c};box-shadow:0 26px 50px #0006,inset 0 0 0 6px #ffffff44"><svg viewBox="0 0 24 24" width=${s} height=${s} fill=none stroke=#fff stroke-width=3.4 stroke-linecap=round stroke-linejoin=round>${p}</svg></div>`;
  add(b(70,'#231f1c',230,'<path d="M8 8L16 16M16 8L8 16"/>'),9)},
 'pick-one'(y){const t=Math.max(y+45,800),h=(1650-t-26)/2,L=C.lifts.slice(0,4);add(L.map((o,i)=>tile(o,66+(i%2)*484,t+(i>>1)*(h+26),464,h,{dead:o.name===C.dead.name,badge:'ABCD'[i],rot:[-2,1.5,1.5,-1.5][i]})).join('')+stamp(112,t+h*.56,72))},
 'pick-two'(y){const t=Math.max(y+75,820),h=1620-t;add(mystery(566,t+26,440,h-50,5)+tile(C.dead,70,t,500,h,{rot:-4,dead:1,name:1}));add(stamp(66,t+h/2-70,92),6)},
 notifications(y){hero(Math.max(y+20,780),6,1000);const m=C.messages,row=(m,top,rot,x)=>`<div class=bub style="left:${x}px;top:${top}px;width:800px;height:176px;background:linear-gradient(165deg,#fff,#f3e6d5);transform:rotate(${rot}deg);color:#231f1c"><div class=abs style="left:30px;top:30px;width:116px;height:116px;border-radius:32px;background:linear-gradient(#F79340,#E26E12);color:#fff;text-align:center;font-size:64px;line-height:114px">${esc(m.who[0])}</div><div class=abs style="left:176px;top:26px;font-size:42px;color:#8a7d70">${esc(m.who)}</div><div class="abs msg" style="left:176px;top:74px;font-size:66px">${esc(m.text)}</div></div>`;
  add(row(m[0],1235,-3,70)+row(m[1],1440,2.5,210),9)},
 chat(y){hero(Math.max(y+190,960),6,1040);add(`<div class="bub msg" data-w=900 style="right:60px;top:${y+38}px;font-size:80px;line-height:134px;padding:0 54px;background:#fff;color:#231f1c;border-bottom-right-radius:18px;transform:rotate(1.5deg)">${esc(C.said[0])}</div><div class=bub style="left:60px;top:${y+190}px;font-size:96px;line-height:150px;padding:0 60px;background:#231f1c;color:#FFF6EA;border-bottom-left-radius:18px;transform:rotate(-3deg)">${esc(C.said[1])}</div>`,5)}};

window.draw=async()=>{await document.fonts.load('900 60px T');document.body.style.setProperty('--x','50%');
 add(`<div class=f id=${ORANGE?'bo':'bd'}></div>`,1);if(!ORANGE)add('<div class=f style="background:radial-gradient(620px 560px at 50% 64%,#E8781Ecc,#b4540f66 50%,transparent)"></div>',1);else add('<div class=f style="background:radial-gradient(560px 520px at 50% 62%,#FFE0B8cc,transparent)"></div>',1);
 LOOK[SPEC.format](headline());add('<div class=f id=grain></div>',50);
 document.querySelectorAll('.msg').forEach(e=>{let s=parseFloat(getComputedStyle(e).fontSize);const w=+e.dataset.w||590;while(s>34&&width(e)>w-(e.dataset.w?108:0))e.style.fontSize=--s+'px'});
 await Promise.all([...document.images].map(i=>i.decode()));return WARN};
