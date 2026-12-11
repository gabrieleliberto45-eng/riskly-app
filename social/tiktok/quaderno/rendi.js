// node rendi.js [due|dilemma|capita]  → out/<scena>.mp4 (1080×1920, 24 fps, con effetti sonori sintetici)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const FPS=24,scene=process.argv.slice(2).length?process.argv.slice(2):['due','dilemma','capita','recupero','limite'];
const SFX={thud:'sine=f=95:d=0.35,afade=t=out:st=0.05:d=0.3,volume=1.6',ding:'sine=f=1318:d=0.5,afade=t=out:st=0.05:d=0.45,volume=0.5',tick:'sine=f=880:d=0.08,afade=t=out:st=0.02:d=0.06,volume=0.5'};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+path.resolve(__dirname,'quaderno.html'));await p.evaluate(()=>document.fonts.ready);
for(const nome of scene){
 const dur=await p.evaluate(n=>vai(n),nome);const dir=path.join('/tmp','q_'+nome);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
 const n=Math.round(dur*FPS);
 for(let i=0;i<n;i++){await p.evaluate(t=>fotogramma(t),i/FPS);await p.screenshot({path:path.join(dir,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:88});}
 const ev=await p.evaluate(n=>sfxLista(n),nome);
 let inp='',fil='',mix='';ev.forEach((e,i)=>{inp+=` -f lavfi -i "${SFX[e[1]].split(',')[0]}"`;fil+=`[${i+1}:a]${SFX[e[1]].split(',').slice(1).join(',')},adelay=${Math.round(e[0]*1000)}|${Math.round(e[0]*1000)}[a${i}];`;mix+=`[a${i}]`;});
 const out=path.join(__dirname,'out',nome+'.mp4');
 execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i ${dir}/%04d.jpg${inp} -filter_complex "${fil}${mix}amix=inputs=${ev.length}:normalize=0,apad[aud]" -map 0:v -map "[aud]" -t ${dur} -c:v libx264 -pix_fmt yuv420p -crf 21 -preset medium -c:a aac -b:a 128k -movflags +faststart "${out}"`,{stdio:'inherit'});
 console.log(nome,dur+'s →',out);}
await b.close()})();
