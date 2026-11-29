const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});await p.goto('file://'+path.resolve(__dirname,'prop.html'));await p.evaluate(()=>document.fonts.ready);
fs.mkdirSync(path.join(__dirname,'out'),{recursive:true});const n=await p.evaluate(()=>window.N);
for(let i=0;i<n;i++){await p.evaluate(i=>window.mostra(i),i);await p.waitForTimeout(400);await (await p.$('#s')).screenshot({path:path.join(__dirname,'out',`0${i+1}.jpg`),type:'jpeg',quality:93})}
await b.close()})();
