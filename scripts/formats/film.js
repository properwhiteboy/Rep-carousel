// node film.js <page dir> plan                 -> prints the plan (length, sounds, cuts, reading windows) as JSON
// node film.js <page dir> still <t,t,...> <out prefix>   PNG stills; "cover" = the cover frame
// node film.js <page dir> film <out.mp4>       1080x1920, 30 fps, 4 exposures per frame for motion blur
const {chromium}=require('playwright'),{spawn,execFileSync}=require('child_process'),path=require('path'),fs=require('fs'),os=require('os');
const [,,dir,mode,...a]=process.argv,url='file://'+path.resolve(dir,'page.html');
async function open(b){const p=await b.newPage({viewport:{width:1080,height:1920}});let bad=null;p.on('pageerror',e=>{bad=e.message});p.on('requestfailed',r=>{bad='missing file '+r.url()});
 await p.goto(url);const plan=await p.evaluate(()=>boot());if(bad)throw Error(bad);
 for(const T of [.1,.5,1,plan.seconds-3]){await p.evaluate(T=>show(T),T);await p.screenshot()}   // first paints decode the pictures
 await p.waitForTimeout(300);if(bad)throw Error(bad);return [p,plan]}
async function part(b,z0,z1,out){const [p]=await open(b);const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','120','-c:v','mjpeg','-i','-','-vf','tmix=frames=4,select=eq(mod(n\\,4)\\,3),setpts=N/30/TB','-r','30','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-color_range','tv',out],{stdio:['pipe','inherit','inherit']});
 const put=async s=>{if(!f.stdin.write(s))await new Promise(r=>f.stdin.once('drain',r))};
 for(let n=z0;n<z1;n++){const T=n/30,calm=await p.evaluate(T=>still_(T),T);let s;for(let q=0;q<4;q++){if(!calm||!q){await p.evaluate(T=>show(T),T+q/240);s=await p.screenshot({type:'jpeg',quality:92})}await put(s)}}
 f.stdin.end();const code=await new Promise(r=>f.on('close',r));if(code)throw Error('ffmpeg failed');await p.close()}
(async()=>{const b=await chromium.launch();try{
 if(mode=='plan'){const [,plan]=await open(b);console.log(JSON.stringify(plan))}
 else if(mode=='still'){const [p,plan]=await open(b);for(const t of a[0].split(',')){if(t=='cover')await p.evaluate(t=>{show(t);cover()},plan.cover);else await p.evaluate(T=>show(T),+t<0?plan.seconds+ +t:+t);await p.screenshot({path:`${a[1]}${t}.png`})}}
 else{const [p,plan]=await open(b);await p.close();const N=+process.env.REP_JOBS||Math.max(2,Math.min(4,os.cpus().length)),F=plan.frames,parts=[...Array(N)].map((_,i)=>path.resolve(dir,`part${i}.mp4`));
  await Promise.all(parts.map((o,i)=>part(b,Math.round(F*i/N),Math.round(F*(i+1)/N),o)));
  const l=path.resolve(dir,'parts.txt');fs.writeFileSync(l,parts.map(x=>`file '${x}'\n`).join(''));execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',l,'-c','copy',a[0]],{stdio:'inherit'});parts.forEach(x=>fs.unlinkSync(x))}
}finally{await b.close()}})().catch(e=>{console.error(e.message);process.exit(1)});
