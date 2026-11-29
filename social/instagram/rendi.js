const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const k=process.argv[2]||'cos',out=process.argv[3]||('ig-'+k);const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
await p.goto('file://'+path.resolve('serio.html'));await p.evaluate(k=>window.serie(k),k);await p.evaluate(()=>document.fonts.ready);const n=await p.evaluate(()=>window.N);fs.mkdirSync(out,{recursive:true});
for(let i=0;i<n;i++){await p.evaluate(i=>window.mostra(i),i);await p.evaluate(()=>document.fonts.ready);await (await p.$('#s')).screenshot({path:path.join(out,String(i+1).padStart(2,'0')+'.jpg'),type:'jpeg',quality:93});}
await b.close();console.log(n,'slide')})();
