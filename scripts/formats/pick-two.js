// Pick-two: 4 to 8 tiles and a 3-second countdown, 2 get sliced, then the plan that's left.
// spec: hook, ask, left, tagline, lifts [{name, reason, kept, img}], rows [{name, value, rest}].
function build(s,c){const X=s.lifts,dead=X.map((_,i)=>i).filter(i=>!X[i].kept),gap=.95,cut=X.map(()=>1e9),h=[],lines=[{u:-9,text:s.ask}],reads=[],snd=[...TIMER_SOUNDS];
 dead.forEach((i,j)=>{const u=cut[i]=4.55+gap*j,last=j==dead.length-1;lines.push({u:u-.1,text:X[i].reason});h.push([u+.5,.12,Math.max(.1,need(X[i].reason,X[i].name,c)-.6)]);reads.push({what:'deleted',lift:X[i].name,text:X[i].reason,from:u,to:u+(last?.75:gap-.1)});snd.push(['slice',u-.07,.8],['hit',u,.95])});
 const EX=4.55+gap+.75,E=EX+3.05,n=s.rows.length;h.push([EX+1.75,.4,Math.max(.3,.35*n-.9)]);
 snd.push(['whoosh',EX-.05,.45],['hit',EX+.14,.7],['ding',EX+.3,.4]);for(let i=0;i<n;i++)snd.push(['pop',EX+.43+i*.1,.3,320+70*i]);
 reads.unshift({what:'hook',text:plain(s.hook),from:0,to:EX},{what:'line',text:plain(s.ask),from:0,to:4.4});
 reads.push({what:'line',text:plain(s.left)+' '+plain(s.tagline),from:EX+.8,to:E-.1},...s.rows.map((r,i)=>({what:'row',text:r.name+' '+r.value,from:EX+.75+i*.1,to:E-.1})));
 const len=mix(4.65,4.2,c);
 const say=[{u:0,until:4.4,text:plain(s.hook)+' '+plain(s.ask)},...dead.map((i,j)=>({u:cut[i],until:j<dead.length-1?cut[i]+gap-.08:EX,text:X[i].name+'. '+X[i].reason,alt:X[i].reason})),{u:EX+.25,until:E,text:plain(s.left)+'. '+plain(s.tagline)}];
 return {say,cut,EX,E,len,tap:len-1.75,holds:h,lines,sounds:snd,reads,cuts:[...dead.map(i=>cut[i]),EX+.14],cover:.72}}

function setup(s){const B=window.B=BOARD(s.lifts.length),n=s.rows.length,pitch=Math.min(n<4?250:182,940/n),h=pitch-20;
 $('grain').insertAdjacentHTML('beforebegin',`<div class=s id=q><div class=h id=t1 style="top:226px;white-space:nowrap;color:#FFF6EA"></div><div class=h id=t2 style="color:#FFD3A6;font-weight:700"></div><div id=board class=f></div>${TIMER(B.mid)}</div>
<div class=s id=win><div class=h id=w1 style="top:226px;color:#fff;white-space:nowrap"></div><div class=h id=w2 style="top:414px;color:#fff;font-weight:700;white-space:nowrap"></div><div id=rows class=f></div></div>`);
 tiles('board',s.lifts,B,false);words('t1',s.hook);const z=fit('t1',B.h>350?134:122,70);st('t2',{top:226+z*1.04+18+'px'});lineInit('t2',PLAN.lines,66,B.top-12-(244+z*1.04));
 words('w1',s.left);fit('w1',170,90);words('w2',s.tagline);fit('w2',66,44);
 $('rows').innerHTML=s.rows.map((r,i)=>`<div class=card id=r${i} style="left:80px;top:${540+i*pitch}px;width:880px;height:${h}px;border-radius:${Math.min(54,h/2)}px;${r.rest?'background:#ffffff33;box-shadow:inset 0 0 0 3px #ffffff66;color:#fff':''}"><div class=abs id=ra${i} style="left:52px;line-height:${h-4}px;color:${r.rest?'#fff':'#C9600F'};font-weight:800;white-space:nowrap">${esc(r.name)}</div><div class=abs id=rb${i} style="right:52px;line-height:${h-4}px;white-space:nowrap">${esc(r.value)}</div></div>`).join('');
 // long names (lifts) take the room short values leave
 const a=Math.min(...s.rows.map((_,i)=>{st('rb'+i,{fontSize:'44px'});return fit('ra'+i,54,34,Math.max(330,740-inkW($('rb'+i))))})),b=Math.min(...s.rows.map((_,i)=>fit('rb'+i,56,34,Math.min(560,740-inkW($('ra'+i))))));s.rows.forEach((_,i)=>{st('ra'+i,{fontSize:a+'px'});st('rb'+i,{fontSize:b+'px'})})}

window.render=t=>{const {cut,EX,E}=PLAN,X=SPEC.lifts,n=X.length,w=P(t,EX,.35);bg(t,w,1-w,P(t,E-.08,.22));
 st('q',{display:t<EX+.6?'block':'none'});st('win',{display:t>=EX&&t<E+.1?'block':'none',opacity:1-P(t,E-.12,.18)});
 rise('t1',t,-.6,.035);st('t1',{opacity:1-P(t,EX,.2)});lineShow('t2',PLAN.lines,t,EX);timer(t);let sh=0,k=0;
 X.forEach((x,i)=>{const [cx,cy]=B.at(i),s=sp(t,-.5+i*.24/n,.76,14),dn=x.kept?-1:1,q=ei(P(t,EX-.05+(x.kept?.05+k++*.03:0),.42));
  sh=Math.max(sh,slice(i,t-cut[i],B.ang,cx,cy,B.w,B.h,cl(s*2),`translateY(${(1-s)*300+q*dn*1700}px) scale(${.6+.4*s}) rotate(${Math.sin(t*1.7+i*2)*.8+q*(i%2?16:-16)}deg)`))});
 shake('board',t,sh);if(t>=EX){rise('w1',t,EX+.22);rise('w2',t,EX+.5);SPEC.rows.forEach((r,i)=>{const s=sp(t,EX+.38+i*.1,.74,14);st('r'+i,{transform:`translateY(${(1-s)*800}px) rotate(${(1-s)*(i%2?8:-8)}deg)`,opacity:cl(s*3)})})}};
window.cover=()=>{st('q',{transform:'translateY(130px)'});st('tm',{opacity:0});st('tn',{opacity:0})};
