const $=q=>document.getElementById(q),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),P=(t,a,d)=>cl((t-a)/d);
const eo=x=>1-Math.pow(1-x,4),ei=x=>x*x*x*x,io=x=>x<.5?8*x*x*x*x:1-Math.pow(-2*x+2,4)/2,ss=x=>x*x*(3-2*x);
const sp=(t,a,z=.62,w=17)=>{t-=a;if(t<=0)return 0;const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))};
const kf=(t,ks)=>{if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<ks[i][0]){const e=ks[i][2]||ss;return ks[i-1][1].map((v,j)=>v+(ks[i][1][j]-v)*e((t-ks[i-1][0])/(ks[i][0]-ks[i-1][0])))}return ks.at(-1)[1]};
const words=(id,h)=>$(id).innerHTML=h.split('|').map(w=>w=='/'?'<br>':`<span class=w>${w}</span>`).join('');
const rise=(id,t,a,st=.07)=>[...$(id).querySelectorAll('.w')].forEach((e,i)=>{const s=eo(P(t,a+i*st,.5));e.style.opacity=s;e.style.transform=`translateY(${(1-s)*.55}em) scale(${.86+.14*s})`;e.style.filter=s<.97?`blur(${(1-s)*22}px)`:''});
const OR='<span style="background:linear-gradient(180deg,#FFAE5E,#E8781E);-webkit-background-clip:text;color:transparent;padding:.05em .06em .12em 0">';
const st=(e,o)=>Object.assign((typeof e=='string'?$(e):e).style,o);
document.body.insertAdjacentHTML('afterbegin','<div class=f id=bo></div><div class=f id=bd></div><div class=f id=bl></div>');document.body.insertAdjacentHTML('beforeend','<div class=f id=grain></div>');
const bg=(t,o,d,l)=>{document.body.style.setProperty('--x',50+28*Math.sin(t*.9)+'%');st('bo',{opacity:o});st('bd',{opacity:d});st('bl',{opacity:l})};
const LINE=(id,y,w=1640,x=-300)=>`<div class=abs id=${id} style="left:${x}px;top:${y}px;width:${w}px;height:12px;border-radius:9px;background:linear-gradient(90deg,transparent,#FFB56B 20%,#fff 50%,#FFB56B 80%,transparent);box-shadow:0 0 40px #FF9A3D"></div>`;
const cutLine=(id,h,ang=-17)=>{const lp=cl((h+.07)/.16);st(id,{opacity:lp>0?1-P(h,.06,.2):0,transform:`rotate(${ang}deg) scaleX(${eo(lp)})`})};
function endInit(o){const T=$('end');if(T)T.remove();document.body.insertAdjacentHTML('beforeend',`<div class=s id=end style="z-index:20"><div id=disc class=abs style="left:190px;top:740px;width:660px;height:660px;border-radius:50%;background:linear-gradient(170deg,#FFC58C,#F2A65A 55%,#E8781E);box-shadow:0 60px 120px #e8781e55"></div>
<div id=sh class=abs style="left:300px;top:1330px;width:440px;height:60px;border-radius:50%;background:radial-gradient(closest-side,#5a260088,transparent)"></div>
<img id=rep class=abs src=${o.img}.png style="height:${o.wide?590:690}px;top:${o.wide?776:676}px;left:120px;width:800px;object-fit:contain;filter:drop-shadow(0 20px 24px #5a260055)">
<div class=h id=e1 style="top:226px;font-size:${o.fs}px;color:#2b2927;white-space:nowrap"></div><div class=h id=e2 style="top:${o.y2||484}px;font-size:58px;font-weight:700;color:#4a4540;line-height:1.22;white-space:nowrap"></div>
<div id=pill class=pill style="left:150px;width:740px;top:1392px;height:124px;line-height:122px;font-size:54px;font-weight:700;letter-spacing:-.02em;color:#fff"></div>
<div id=tap class=abs style="left:740px;top:1395px;width:130px;height:130px;border-radius:50%;background:#ffffff66;border:5px solid #fff"></div></div>`);words('e1',o.h1);words('e2',o.sub);window.EO=o}
function endCard(t,T0){st('end',{display:t>=T0?'block':'none'});if(t<T0)return;t-=T0;const o=EO;rise('e1',t,.05,.05);rise('e2',t,.45,.04);const d=sp(t,.1,.7,12),s=sp(t,.2,.86,12);st('disc',{transform:`scale(${d})`});st('rep',{transform:`translateY(${(1-s)*900+Math.sin(t*2.6)*4}px)`,opacity:cl(s*4)});st('sh',{opacity:s});
 const T=o.tap,p=sp(t,.7,.65,15),f=t>=T,pr=t>T-.1&&t<T+.08?.95:1;$('pill').textContent=f?o.done:o.pill;st('pill',{background:f?'#2b2927':'linear-gradient(#F79340,#E26E12)',boxShadow:f?'0 24px 50px #0004':'0 24px 50px #E8781E77',transform:`scale(${p*pr*(f?1+.06*Math.exp(-(t-T)*9):1)})`});
 const c=eo(P(t,T-.5,.45)),z=P(t,T+.08,.25);st('tap',{opacity:c*(1-z),transform:`translate(${(1-c)*260}px,${(1-c)*420}px) scale(${t>T-.1?.85+z*.6:1})`})}

// Loop: over the last LOOPSEC the end card swipes up like the next Reel and the opening is already moving underneath (u < 0).
const LOOPSEC=.55;window.frame=(T,u,dur,E)=>{const s=T-dur;if(s<-LOOPSEC){render(u);st('end',{background:'none',transform:'none',borderRadius:0,boxShadow:'none'});return}
 render(s);endCard(u,E);const q=ei(P(s,-LOOPSEC,.5)),x=50+28*Math.sin(u*.9);st('end',{background:`radial-gradient(900px 800px at ${x}% 60%,#FFDDB9,transparent),linear-gradient(#FFFCF7,#F7EFE3)`,transform:`translateY(${-2080*q}px) scale(${1-.05*Math.min(1,q*6)})`,borderRadius:Math.min(1,q*20)*90+'px',boxShadow:'0 40px 90px #0006'})};
