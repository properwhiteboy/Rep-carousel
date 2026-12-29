// Pick-one: options A, B, C ... and a 3-second countdown, slices, a duel between the last two, the one that stays.
// spec: hook, ask, duel, stays, lifts [{name, reason, kept, letter, img}], rival (index of the last one deleted).
function build(s,c){const X=s.lifts,K=X.findIndex(l=>l.kept),R=s.rival,first=X.map((_,i)=>i).filter(i=>i!=K&&i!=R),gap=mix(.75,.68,c),cut=X.map(()=>1e9),h=[],lines=[{u:-9,text:s.ask}],reads=[];
 const say=i=>`${X[i].name}: ${X[i].reason}`,x=(i,seen)=>Math.max(.1,need(X[i].reason,X[i].name,c)-seen);
 first.forEach((i,j)=>{const u=cut[i]=4.55+gap*j;lines.push({u:u-.1,text:say(i),short:X[i].reason});h.push([u+.45,.12,x(i,gap-.25)]);reads.push({what:'deleted',lift:X[i].name,text:say(i),from:u,to:u+gap-.1})});
 const D=4.55+gap*(first.length-1)+.65,F=cut[R]=D+1.8,W=F+.6,E=F+3;lines.push({u:D+.2,text:s.duel},{u:F-.03,text:say(R),short:X[R].reason});
 const win=s.stays+' '+X[K].reason;h.push([F+.18,.1,x(R,.2)],[F+1.85,.4,Math.max(.2,need(win,'',c)-1.7)]);
 reads.push({what:'line',text:plain(s.duel),from:D+.3,to:F-.05},{what:'deleted',lift:X[R].name,text:say(R),from:F+.05,to:F+.38},{what:'kept',lift:X[K].name,text:plain(win),from:F+1.15,to:E-.1});
 reads.unshift({what:'hook',text:plain(s.hook),from:0,to:F+.35},{what:'line',text:plain(s.ask),from:0,to:4.4});
 const snd=[...TIMER_SOUNDS],cuts=[];[...first,R].forEach(i=>{snd.push(['slice',cut[i]-.07,.8],['hit',cut[i],.95]);cuts.push(cut[i])});
 snd.push(['whoosh',D,.35],['hit',D+.5,.4],['riser',D+.55,.35,1.2],['whoosh',F+.35,.4],['hit',W+.02,.75],['ding',F+.75,.5],['tick',F+1.15,.4,1500]);
 for(let k=0,seen=0;k<1.25;k+=1/240){const f=Math.floor(3*k+2.3*k*k);if(f!=seen){seen=f;snd.push(['tick',D+.55+k,.7,1100+90*f])}}
 const len=mix(4.2,4.05,c);
 const talk=i=>({text:X[i].name+'. '+X[i].reason,alt:X[i].reason}),said=[{u:0,until:4.4,text:plain(s.hook)+' '+plain(s.ask)},...first.map((i,j)=>({u:cut[i],until:j<first.length-1?cut[i]+gap-.08:D+.1,...talk(i)})),{u:D+.2,until:F-.08,text:s.duel},{u:F,until:F+.6,...talk(R)},{u:F+.72,until:E,text:win}];
 return {say:said,K,R,first,cut,D,F,W,E,len,tap:len-1.7,holds:h,lines,sounds:snd,reads,cuts:[...cuts,W+.02],cover:.72}}

function setup(s){const n=s.lifts.length,B=window.B=BOARD(n);
 $('grain').insertAdjacentHTML('beforebegin',`<div class=s id=q><div class=h id=t1 style="top:226px;white-space:nowrap;color:#FFF6EA"></div><div class=h id=t2 style="top:384px;color:#FFD3A6;font-weight:700"></div><div id=board class=f></div>${TIMER(B.mid)}</div>
<div class=s id=win><div class=h id=w1 style="top:1212px;color:#FFF6EA;white-space:nowrap"></div><div class=h id=w2 style="top:1356px;color:#fff;font-weight:600;line-height:1.2;width:870px;left:85px;text-wrap:balance"></div></div>`);
 tiles('board',s.lifts,B,true);words('t1',s.hook);const z=fit('t1',122,70);st('t2',{top:226+z*1.04+24+'px'});lineInit('t2',PLAN.lines,72,B.top-20-(250+z*1.04));
 words('w1',s.stays);fit('w1',130,80);words('w2',s.lifts[PLAN.K].reason);fit('w2',58,44,870,150)}

window.render=t=>{const {K,R,cut,D,F,W,E}=PLAN,X=SPEC.lifts,n=X.length,w=P(t,W-.02,.3),ds=Math.min(1.45,402/B.h);bg(t,w,1-w,P(t,E-.08,.22));
 st('q',{display:t<E+.1?'block':'none',opacity:1-P(t,E-.12,.18)});st('win',{display:t>=W-.05&&t<E+.1?'block':'none',opacity:1-P(t,E-.12,.18)});
 rise('t1',t,-.6,.035);st('t1',{opacity:1-P(t,F+.35,.2)});lineShow('t2',PLAN.lines,t,F+.35);timer(t);let sh=0;
 X.forEach((x,i)=>{let [cx,cy]=B.at(i),sc=1,rot=Math.sin(t*1.7+i*2)*.9;const s=sp(t,-.5+i*.24/n,.76,14),h=t-cut[i];let op=cl(s*2);
  if(i==K||i==R){const m=io(P(t,D,.55)),up=(i<(i==K?R:K));cx+=(520-cx)*m;cy+=((up?749:1211)-cy)*m;sc=1+(ds-1)*m;
   if(t>D+.55&&t<F){const k=t-D-.55,on=Math.floor(3*k+2.3*k*k)%2==(i==R?0:1);sc*=on?1.07:.93;op=on?1:.45}}
  else{const q=ei(P(t,D,.35));cy+=q*(cy<B.mid?-1300:1300);cx+=q*(i%2?300:-300);rot+=q*30*(i%2?1:-1)}
  if(i==K){const g=io(P(t,F+.3,.5));sc+=(1.85-sc)*g;cy+=(811-cy)*g;if(t>F+.55)rot=Math.sin(t*2)}
  if(i==R){const q=ei(P(t,F+.35,.32));cy-=q*1500;rot-=q*20}
  st('c'+i,{zIndex:i==K?5:1});sh=Math.max(sh,slice(i,h,B.ang,cx,cy,B.w,B.h,op,`translateY(${(1-s)*300}px) scale(${(.6+.4*s)*sc}) rotate(${rot}deg)`))});
 shake('board',t,sh);if(t>=W-.05){rise('w1',t,F+.75);rise('w2',t,F+1.05,.04)}};
window.cover=()=>{st('q',{transform:'translateY(130px)'});st('tm',{opacity:0});st('tn',{opacity:0})};
