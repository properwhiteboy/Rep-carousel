const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');const n=process.env.H,pl=require('./plan.json')[n];
const U=t=>{let add=0;for(const [u,l,x] of pl.holds){const t0=u+add,L=l+x;if(t<t0)return t-add;if(t<t0+L)return u+(t-t0)*l/L;add+=x}return t-add};
const DUR=pl.end+pl.len+pl.holds.reduce((a,h)=>a+h[2],0);
const NF=Math.round(DUR*30);
(async()=>{const [,,mode,...r]=process.argv;if(mode=='dur'){console.log(Math.round(DUR*30));return}
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',n,e.message));
await p.goto('file://'+path.resolve(n+'.html'));await p.evaluate(async()=>{await document.fonts.load('800 60px T');await Promise.all([...document.images].map(i=>i.decode()))});
for(const T of [.1,.5,1]){await p.evaluate(T=>frame(T,T,999,900),T);await p.screenshot()}await p.waitForTimeout(400);
if(mode=='still'){for(const t of r){await ((T)=>p.evaluate(a=>frame(...a),[T,U(T),NF/30,pl.end]))(+t<0?NF/30+ +t:+t);await p.screenshot({path:`${n}_${t}.jpg`,type:'jpeg',quality:85})}}
else{const [a,z,out]=[+r[0],+r[1],r[2]];const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','120','-c:v','mjpeg','-i','-','-vf','tmix=frames=4,select=eq(mod(n\\,4)\\,3),setpts=N/30/TB','-r','30','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-color_range','tv',out],{stdio:['pipe','inherit','inherit']});
for(let q=a*4;q<z*4;q++){await ((T)=>p.evaluate(a=>frame(...a),[T,U(T),NF/30,pl.end]))((q>>2)/30+(q%4)/240);const s=await p.screenshot({type:'jpeg',quality:92});if(!f.stdin.write(s))await new Promise(r=>f.stdin.once('drain',r))}f.stdin.end();await new Promise(r=>f.on('close',r))}
await b.close()})()
