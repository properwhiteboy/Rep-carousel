// node cover-shot.js <page dir> <out.png>   the thumbnail (cover.html + cover.js), 1080x1920
const {chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch();try{const p=await b.newPage({viewport:{width:1080,height:1920}});let bad=null;p.on('pageerror',e=>{bad=e.message});p.on('requestfailed',r=>{bad='missing file '+r.url()});
 await p.goto('file://'+path.resolve(process.argv[2],'cover.html'));const w=await p.evaluate(()=>draw());if(bad)throw Error(bad);await p.screenshot({path:process.argv[3]});console.log(JSON.stringify(w))}finally{await b.close()}})().catch(e=>{console.error(e.message);process.exit(1)});
