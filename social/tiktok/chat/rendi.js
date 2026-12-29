// node rendi.js [indici…] (8b = video 9 con l'apertura nuova di GANCI)  → out/NN.mp4 (1080×1920, 24 fps, musica originale + un "pop" per messaggio)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const M=path.join(__dirname,'..','quaderno','musica'),dir=__dirname;
(async()=>{const b=await chromium.launch();
const quali=process.argv.length>2?process.argv.slice(2):[...Array(30).keys()].map(String);
async function lavoro(){const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+dir+'/chat.html');await p.evaluate(()=>document.fonts.ready);
 for(let q;(q=quali.shift())!==undefined;){const i=parseInt(q),b2=q.endsWith('b');const info=await p.evaluate(([n,b])=>vai(n,b),[i,b2]);const nome=String(i+1).padStart(2,'0')+(b2?'b':'');
  const fr=`/tmp/chat_${nome}`;fs.rmSync(fr,{recursive:true,force:true});fs.mkdirSync(fr);let prec,buf;
  for(let k=0,n=Math.round(info.dur*24);k<n;k++){await p.evaluate(t=>fotogramma(t),k/24);const stato=await p.evaluate(()=>document.getElementById('s').outerHTML);
   if(stato!==prec){buf=await p.screenshot({type:'jpeg',quality:90});prec=stato;}fs.writeFileSync(`${fr}/${String(k).padStart(4,'0')}.jpg`,buf);}
  const [mus,vol]=i%2?['groove.mp3',.30]:['tensione.mp3',.34];const D=info.dur;
  const suoni=info.pop.map(([t,w])=>[t,w==='!'?110:(w==='M'?880:660),w==='!'?.35:.09,w==='!'?1.3:.4]).concat([[info.fine,1318,.5,.45]]);
  let args=['-y','-loglevel','error','-framerate','24','-i',`${fr}/%04d.jpg`,'-i',path.join(M,mus)],fil=`[1:a]atrim=0:${D},volume=${vol},afade=t=out:st=${D-.7}:d=0.7[m];`,mix='[m]';
  suoni.forEach(([t,f,l,v],k)=>{args.push('-f','lavfi','-i',`sine=f=${f}:d=${l}`);fil+=`[${k+2}:a]afade=t=out:st=0.02:d=${l-.02},volume=${v},adelay=${Math.round(t*1000)}|${Math.round(t*1000)}[a${k}];`;mix+=`[a${k}]`;});
  args.push('-filter_complex',`${fil}${mix}amix=inputs=${suoni.length+1}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[a]`,'-map','0:v','-map','[a]','-t',String(D),'-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-preset','medium','-c:a','aac','-b:a','128k','-ar','48000','-movflags','+faststart',path.join(dir,'out',nome+'.mp4'));
  execFileSync('ffmpeg',args,{stdio:'inherit'});fs.rmSync(fr,{recursive:true,force:true});console.log(nome,D.toFixed(1)+'s');}}
await Promise.all([lavoro(),lavoro(),lavoro()]);await b.close()})();
