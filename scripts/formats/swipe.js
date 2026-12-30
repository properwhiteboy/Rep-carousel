// Swipe: cards get swiped DELETED or KEPT, the last one is a fake-out, then the lifts that match.
// spec: hook, nope, stays, matches, tagline, stamps {deleted, kept}, lifts [{name, reason, kept, img}] in swipe order (last one kept).
function build(s,c){const n=s.lifts.length,L=n-1,S=[-.35],G=[.65],gap=mix(.6,.5,c),up=.7;
 for(let i=1;i<n;i++){S[i]=G[i-1]+gap+.05;G[i]=S[i]+up}
 const Z=S[L],M0=Z+1.7,E=M0+2.35,x=(l,seen)=>Math.max(0,need(l.reason,l.name,c)-seen),h=[];
 s.lifts.forEach((l,i)=>h.push(i?[S[i]+.12,.2,x(l,.52)]:[.2,.08,x(l,.47)]));
 h.push([Z+.82,.12,Math.max(.2,need(s.nope,'',c)-.35)],[Z+1.38,.04,Math.max(.2,need(s.stays,'',c)-.65)],[M0+1.4,.4,mix(.4,.3,c)]);
 const len=mix(4.65,4.2,c),snd=[],kept=s.lifts.filter(l=>l.kept).length;
 for(let i=0;i<L;i++){snd.push(['whoosh',G[i]-.05,.4,.3],s.lifts[i].kept?['ding',G[i]+.08,.45]:['thud',G[i]+.08,.7]);snd.push(['hit',S[i+1]-.05,.32])}
 snd.push(['tick',Z+.4,.6,600],['thud',Z+.72,.35],['riser',Z+.75,.4,.45],['ding',Z+1.35,.55],['whoosh',Z+1.43,.4,.3],['hit',M0+.06,.75],['ding',M0+.3,.4],['tick',M0+.75,.5,1500]);
 for(let i=0;i<kept;i++)snd.push(['pop',M0+.27+i*.1,.35,420+130*i]);
 const reads=s.lifts.map((l,i)=>({what:l.kept?'kept':'deleted',lift:l.name,text:l.reason,from:i?S[i]:0,to:i<L?G[i]-.12:Z+.46}));
 reads.unshift({what:'hook',text:plain(s.hook),from:0,to:Z+.46});
 reads.push({what:'line',text:plain(s.nope),from:Z+.5,to:Z+.95},{what:'line',text:plain(s.stays),from:Z+1,to:M0},{what:'line',text:plain(s.matches),from:M0+.3,to:E-.1},{what:'line',text:plain(s.tagline),from:M0+.95,to:E-.1});
 const say=s.lifts.map((l,i)=>{const h=i?'':plain(s.hook)+'. ';return {u:i?S[i]+.04:0,until:i<L?G[i]+.2:Z+.48,text:h+l.name+'. '+l.reason,alt:i<L?h+l.reason:''}});
 say.push({u:Z+.5,until:Z+.96,text:s.nope},{u:Z+1,until:M0-.05,text:s.stays},{u:M0+.25,until:E,text:plain(s.matches)+'. '+plain(s.tagline)});
 return {say,S,G,Z,M0,E,L,len,tap:len-1.75,holds:h,sounds:snd,reads,cuts:[...G.slice(0,L).map(g=>g+.05),M0+.06],cover:.45}}

function setup(s){const X=s.lifts,n=X.length,kept=X.filter(l=>l.kept),K=kept.length;
 const big='position:absolute;padding:0 44px;height:128px;line-height:122px;font-size:78px;border-radius:36px;';
 $('grain').insertAdjacentHTML('beforebegin',`<div class=s id=a><div class=h id=t1 style="top:222px;color:#fff"></div><div id=deck class=f></div>
<div id=bx class=abs style="left:280px;top:1365px;width:150px;height:150px;border-radius:50%"><svg width=150 height=150 fill=none stroke-width=15 stroke-linecap=round><path d="M52 52L98 98M98 52L52 98"/></svg></div>
<div id=bk class=abs style="left:610px;top:1365px;width:150px;height:150px;border-radius:50%"><svg width=150 height=150 fill=none stroke-width=15 stroke-linecap=round stroke-linejoin=round><path d="M46 78L68 100L106 54"/></svg></div>
<div id=fg class=abs style="width:120px;height:120px;border-radius:50%;background:#2b292733;border:5px solid #fff;z-index:30;box-shadow:0 8px 24px #0003"></div></div>
<div class=s id=m><div class=h id=m1 style="top:228px;color:#FFF6EA;white-space:nowrap"></div><div id=mc class=f></div><div class=h id=m2 style="top:1420px;color:#FFD3A6;font-weight:600;white-space:nowrap"></div></div>`);
 $('deck').innerHTML=X.map((x,i)=>`<div class=card id=c${i} style="left:120px;top:470px;width:800px;height:870px;border-radius:96px;z-index:${20-i};overflow:hidden"><div class=abs style="inset:0 0 270px 0;background:radial-gradient(closest-side,#FFD9B0,#FFD9B000)"></div><img src="${x.img}" style="left:80px;top:56px;width:640px;height:490px"><div class=abs id=nm${i} style="left:56px;top:572px;height:110px;line-height:110px;font-weight:800;letter-spacing:-.045em;white-space:nowrap">${esc(x.name)}</div><div class=abs id=rs${i} style="left:58px;top:690px;width:690px;line-height:1.16;font-weight:600;color:#4f4942;text-wrap:balance">${esc(x.reason).replace(/\s*\|\s*/g,'<br>')}</div>
<div class=pill id=n${i} style="${big}right:50px;top:60px;background:#2b2927;color:#FFF6EA">${esc(s.stamps.deleted)}</div><div class=pill id=y${i} style="${big}left:50px;top:60px;background:linear-gradient(#F79340,#E26E12);color:#fff">${esc(s.stamps.kept)}</div></div>`).join('');
 X.forEach((_,i)=>{fit('nm'+i,92,46,690);fit('rs'+i,58,46,692,136)});
 // where the matches land: 1 = one big card, 2 = the diagonal pair, 3-4 = a loose 2 x 2
 const B=K==1?[[240,500,560,820,0]]:K==2?[[80,470,460,520,-6],[500,850,460,520,6]]:[[84,470,424,440,-5],[532,500,424,440,4],[K==3?308:84,930,424,440,K==3?-3:4],[532,960,424,440,-4]];
 window.BOX=B;$('mc').innerHTML=kept.map((x,i)=>{const [l,t,w,h]=B[i];return `<div class=card id=z${i} style="left:${l}px;top:${t}px;width:${w}px;height:${h}px;border-radius:80px"><img src="${x.img}" style="left:40px;top:${K==1?70:46}px;width:${w-80}px;height:${h-(K==1?240:190)}px"><div class=abs id=zn${i} style="left:0;right:0;bottom:${K==1?60:44}px;text-align:center;white-space:nowrap">${esc(x.name)}</div></div>`}).join('');
 kept.forEach((_,i)=>fit('zn'+i,K==1?64:K==2?50:44,30,B[i][2]-50));
 words('m1',s.matches);fit('m1',160,90);words('m2',s.tagline);fit('m2',62,44);
 // one size for all three headlines, so it doesn't jump mid-Reel
 window.HS=[s.hook,s.nope,s.stays];let z=104;HS.forEach(h=>{words('t1',h);st('t1',{whiteSpace:'nowrap'});z=Math.min(z,fit('t1',104,64,SAFE_W,226))});st('t1',{fontSize:z+'px'});window.HD=null}

window.render=t=>{const {S,G,Z,M0,E,L}=PLAN,X=SPEC.lifts,mm=P(t,M0,.3);bg(t,1,mm,P(t,E-.08,.22));st('a',{display:t<M0+.5?'block':'none'});st('m',{display:t>=M0&&t<E+.12?'block':'none',opacity:1-P(t,E-.1,.18)});
 const k=t>=Z+1?2:t>=Z+.52?1:0,at=[-.6,Z+.46,Z+.94][k];if(window.HD!==k){words('t1',HS[k]);window.HD=k}rise('t1',t,at,k?.03:.04);st('t1',{opacity:1-P(t,M0,.2)});let nx=0,nk=0,fx=0,fo=0,fy=0;
 X.forEach((x,i)=>{const top=i==0?1:sp(t,S[i]-.18,.8,15),g=G[i];let dx=0;const dir=x.kept?1:-1;
  // the fake-out hesitates: it only leans, so its words stay on screen
  if(i==L)dx=kf(t,[[Z+.4,[0]],[Z+.75,[-70]],[Z+1.1,[-76]],[Z+1.42,[150],io],[Z+1.7,[1300],x=>x*x]])[0];
  else dx=kf(t,[[g-.18,[0]],[g+.12,[dir*190]],[g+.42,[dir*1300],x=>x*x]])[0];
  const en=i==0?(1-sp(t,-.36,.86,13))*1150:0,dep=i==0?0:1-top,show=t<g+1.4&&(i<2||t>=S[i-1]-.4);
  st('c'+i,{display:show?'block':'none',transform:`translate(${dx}px,${dep*-44+Math.abs(dx)*.05+en}px) scale(${1-.07*dep}) rotate(${dx*(i==L&&dx<0?.055+.03*Math.sin(t*34)*cl((t-Z-.7)*5):.028)+en*.012}deg)`,transformOrigin:'50% 120%',filter:dep>.02?`brightness(${1-.12*dep})`:'',opacity:i==1?cl((t-.12)*8):1});
  const nl=cl(i==L?(-dx-12)/45:(-dx-30)/110),yl=cl((dx-30)/110);st('n'+i,{opacity:nl,transform:`rotate(9deg) scale(${1.3-.3*nl})`});st('y'+i,{opacity:yl,transform:`rotate(-9deg) scale(${1.3-.3*yl})`});
  if(Math.abs(dx)>1&&Math.abs(dx)<1290){nx=Math.max(nx,nl);nk=Math.max(nk,yl)}
  const a0=i==L?Z+.2:g-.36,a1=i==L?Z+1.5:g+.2;if(t>a0&&t<a1+.15){fo=eo(P(t,a0,.15))*(1-P(t,a1,.15));fx=460+dx;fy=1275-Math.abs(dx)*.08}});
 st('deck',{opacity:t>M0-.35?1-P(t,M0,.2):1});st('fg',{opacity:fo,left:fx+'px',top:fy+'px'});
 st('bx',{background:nx>.3?'#2b2927':'#fff',transform:`scale(${(1+.22*nx)*(1-mm)*sp(t,-.22,.6,16)})`,boxShadow:'0 20px 44px #5a1f0055'});$('bx').firstChild.setAttribute('stroke',nx>.3?'#fff':'#2b2927');
 st('bk',{background:nk>.3?'#FFF6EA':'#fff',transform:`scale(${(1+.22*nk)*(1-mm)*sp(t,-.15,.6,16)})`,boxShadow:nk>.3?'0 0 0 14px #ffffff55':'0 20px 44px #5a1f0055'});$('bk').firstChild.setAttribute('stroke','#E8781E');
 if(t>=M0){rise('m1',t,M0+.12);rise('m2',t,M0+.6,.05);BOX.forEach((b,i)=>{if(!$('z'+i))return;const s=sp(t,M0+.15+i*.1,.62,13),d=i%2||BOX.length==1?1:-1;st('z'+i,{transform:`translate(${(1-s)*800*d}px,${Math.sin(t*2.2+i*2)*8}px) rotate(${b[4]*s+(1-s)*40*d}deg)`})})}};

// Cover: the settled opening, moved down so it sits in the middle of Instagram's 3:4 grid crop.
window.cover=()=>{st('a',{transform:'translateY(70px)'});st('fg',{opacity:0})};
