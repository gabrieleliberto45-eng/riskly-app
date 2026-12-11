const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});await p.goto('file://'+path.resolve(__dirname,'tt.html'));await p.evaluate(()=>document.fonts.ready);
const ser={oro:'tt-01-lotto-oro',eurusd:'tt-02-lotto-eurusd',recupero:'tt-03-recupero',serie:'tt-04-perdite-di-fila',diario:'tt-05-diario',rischio:'tt-06-rischio',costi:'tt-07-costi',stop:'tt-08-stop-largo',winrate:'tt-09-win-rate',prop:'tt-10-limite-prop',dd10:'tt-11-meno-10',lottofisso:'tt-12-lotto-fisso',martingala:'tt-13-raddoppiare',recap:'tt-14-tre-regole'};
for(const [k,dir] of Object.entries(ser)){await p.evaluate(k=>window.serie(k),k);const n=await p.evaluate(()=>window.N);const out=path.join(__dirname,dir);fs.mkdirSync(out,{recursive:true});
 for(let i=0;i<n;i++){await p.evaluate(i=>window.mostra(i),i);await p.waitForTimeout(350);await (await p.$('#s')).screenshot({path:path.join(out,String(i+1).padStart(2,'0')+'.jpg'),type:'jpeg',quality:93})}
 console.log(k,n)}
await b.close()})();
