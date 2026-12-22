const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});await p.goto('file://'+path.resolve(__dirname,'prop3.html'));await p.evaluate(()=>document.fonts.ready);
const ser={cos:'ig-01-cos-e-riskly',software:'ig-02-software',journal:'ig-03-journal',news:'ig-04-news',strumenti:'ig-05-strumenti',lotto:'ig-06-lotto',serie:'ig-07-serie-perdite'};
for(const [k,dir] of Object.entries(ser)){if(process.argv[2]&&!process.argv.slice(2).includes(k))continue;await p.evaluate(k=>window.serie(k),k);const n=await p.evaluate(()=>window.N);const out=path.join(__dirname,'..',dir);fs.mkdirSync(out,{recursive:true});
 for(let i=0;i<n;i++){await p.evaluate(i=>window.mostra(i),i);await p.waitForTimeout(350);await (await p.$('#s')).screenshot({path:path.join(out,String(i+1).padStart(2,'0')+'.jpg'),type:'jpeg',quality:93})}
 console.log(k,n)}
await b.close()})();
