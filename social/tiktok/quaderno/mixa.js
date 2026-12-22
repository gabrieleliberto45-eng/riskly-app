// node mixa.js <scena> <musica.mp3> [volume=0.32] [inizio=0]
// Rifà l'MP4 di una scena con una base musicale originale sotto gli effetti sonori (riusa i fotogrammi in /tmp/q_<scena>)
const {execSync}=require('child_process');const path=require('path'),fs=require('fs');
const [nome,musica,vol='0.32',inizio='0']=process.argv.slice(2);
const DUR={due:13,dilemma:11,capita:10,recupero:12,limite:11,stop:12,raddoppio:14,quante:13,costi:12,pari:11}[nome];const FPS=24;
const SFX={thud:'sine=f=95:d=0.35,afade=t=out:st=0.05:d=0.3,volume=1.4',ding:'sine=f=1318:d=0.5,afade=t=out:st=0.05:d=0.45,volume=0.45',tick:'sine=f=880:d=0.08,afade=t=out:st=0.02:d=0.06,volume=0.45'};
const EV={due:[[2,'thud'],[3.2,'thud'],[4.4,'thud'],[5.6,'thud'],[6.8,'thud'],[8.2,'ding'],[10.6,'tick']],dilemma:[[4.4,'tick'],[5.4,'tick'],[6.4,'tick'],[7.4,'ding']],capita:[[3,'thud'],[6.6,'ding']],recupero:[[2,'thud'],[4.4,'tick'],[5.4,'tick'],[6.4,'tick'],[8.2,'ding']],limite:[[4.4,'tick'],[5.4,'tick'],[6.4,'tick'],[7.4,'ding']],stop:[[3,'tick'],[3.8,'tick'],[4.6,'thud'],[9,'ding']],raddoppio:[[1.6,'thud'],[2.75,'thud'],[3.9,'thud'],[5.05,'thud'],[6.2,'thud'],[7.35,'thud'],[11.4,'ding']],quante:[[2,'tick'],[2.6,'tick'],[3.2,'thud'],[4.4,'tick'],[5.6,'tick'],[6.8,'tick'],[8,'thud'],[10.8,'ding']],costi:[[2,'tick'],[3,'tick'],[4,'tick'],[5,'thud'],[9,'ding']],pari:[[4.4,'tick'],[5.4,'tick'],[6.4,'tick'],[7.4,'ding']]}[nome];
let inp=` -ss ${inizio} -i "${musica}"`,fil=`[1:a]atrim=0:${DUR},asetpts=PTS-STARTPTS,volume=${vol},afade=t=in:st=0:d=0.4,afade=t=out:st=${DUR-0.7}:d=0.7[mus];`,mix='[mus]';
EV.forEach((e,i)=>{inp+=` -f lavfi -i "${SFX[e[1]].split(',')[0]}"`;fil+=`[${i+2}:a]${SFX[e[1]].split(',').slice(1).join(',')},adelay=${Math.round(e[0]*1000)}|${Math.round(e[0]*1000)}[a${i}];`;mix+=`[a${i}]`;});
const out=path.join(__dirname,'out',nome+'.mp4');
execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i /tmp/q_${nome}/%04d.jpg${inp} -filter_complex "${fil}${mix}amix=inputs=${EV.length+1}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[aud]" -map 0:v -map "[aud]" -t ${DUR} -c:v libx264 -pix_fmt yuv420p -crf 21 -preset medium -c:a aac -b:a 160k -movflags +faststart "${out}"`,{stdio:'inherit'});
console.log(nome,'ok →',out);
