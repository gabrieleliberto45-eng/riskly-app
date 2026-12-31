const $=q=>document.querySelector(q),cl=x=>Math.max(0,Math.min(1,x)),ease=x=>1-Math.pow(1-cl(x),3),mix=(a,b,k)=>a+(b-a)*k;
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0'),sec=s=>hm(s/60)+'<i>:'+String(Math.floor(s%60)).padStart(2,'0')+'</i>',eu=n=>n.toFixed(0).replace(/\B(?=(\d{3})+$)/g,'.');
const F='Oro future COMEX, candele a 5 minuti (Yahoo Finance). ',E='Esempio storico, non è consulenza finanziaria né un segnale.';
// scena: [inizio, titolo, corpo, orologio(k 0-1, secondi)]. Testi e numeri: vedi nota in fondo.
const conto=(h)=>(k,s)=>sec(h*60-4+Math.min(3,s)),corri=(a,b,d)=>(k,s)=>sec(mix(a*60,b*60-1,ease(s/d))),fermo=x=>()=>x;
const EP={
payrolls:{data:'Venerdì 4 dicembre 2026 · oro',musica:'tensione',fonte:F+'Posti di lavoro: attese Dow Jones. '+E,
 fine:['Fermo non vuol','dire tranquillo.'],fine2:['Prima di entrare,','guarda l’orologio.'],
 card:{ora:'07:39',data:'Domenica 29 novembre 2026',img:'2026-11-29-settimana-payrolls-fed-oro.jpg',t:'La settimana che arriva: ISM, ADP e payrolls di venerdì 4 dicembre prima della Fed del 9'},cal:['venerdì 4 dicembre','14:30','Posti di lavoro USA','attesi +86 mila'],
 scene:[[0,'Il grafico è fermo.\nEntri?','G',conto(870)],[4,'+66 $ in 5 minuti.','G',corri(870,875,1.2)],[7.4,'Avevi venduto?\nStop saltato.','G',fermo(sec(874*60+59))],[10.4,'Era uscito il dato sul lavoro USA.','N',fermo('14:30')],[14.6,'Torniamo indietro.','',null],[16,'L’orario era già scritto.','C',null],[20.6,'','FIN',null]],
 num:[['+86 mila','attesi',86,'#3A4D69'],['−6 mila','usciti',-6,'#F2B83A']],
 grafico(t){const D=DATI.payrolls,z=ease((t-4)/.25);let s=candele(D,60,130,64,[mix(3650,3645,z),mix(3672,3738,z)],t<4?5:6,z);
  if(t<4){const a=Y(3666.3),b=Y(3654.1);s=`<rect x="40" y="${a}" width="700" height="${b-a}" fill="#F2B83A" opacity=".13"/>`+s+`<text x="60" y="${a-26}" fill="#F2B83A" font-size="46" font-weight="800">25 minuti: 12 $</text>`+attesa(X(5),t)}
  else{s+=etic(X(5)+50,Y(3728.5)+16,'3.728 $',cl((t-4.2)/.2))+etic(X(5)+50,Y(3662)+16,'3.662 $',cl((t-4.2)/.2));if(t>7.4)s+=riga(3682,'stop a 20 $ di chi vende',ease((t-7.4)/.3))}return s}},
fed:{data:'Mercoledì 9 dicembre 2026 · oro',musica:'tensione',fonte:F+'Rialzo atteso al 95% (CME FedWatch). '+E,
 fine:['Il primo movimento','non è la risposta.'],fine2:['Le notizie hanno','un orario. O due.'],
 card:{ora:'11:14',data:'Mercoledì 9 dicembre 2026',cit:'«Spesso il primo movimento viene corretto durante la conferenza stampa delle 20:30»',s:'Riskly News, quella mattina alle 11:14'},cal:['mercoledì 9 dicembre','20:00','Decisione della Fed','attesa +0,25','20:30','Conferenza stampa',''],
 scene:[[0,'Tutti si aspettavano\nquesta mossa della Fed.','G',conto(1200)],[4,'L’oro perde 70 $\nin 10 minuti.','G',corri(1200,1210,1.6)],[7.4,'Vendi anche tu?','G',corri(1210,1230,2.6)],[10.4,'Alle 20:30 inizia la conferenza stampa.','G',(k,s)=>sec(mix(1230*60,1325*60-1,cl((s-.8)/3.4)))],[15.2,'Fino a +70 $ sopra\nla partenza. Stessa sera.','G',fermo(sec(1324*60+59))],[18,'Torniamo indietro.','',null],[19.4,'Due orari,\nnon uno.','C',null],[24,'','FIN',null]],
 grafico(t){const D=DATI.fed;let n=6;if(t>=4)n=6+Math.min(2,1+Math.floor((t-4)/.8));if(t>=7.4)n=8+Math.min(4,Math.floor((t-7.4)/.62)+1);if(t>=11.2)n=12+Math.floor(cl((t-11.2)/3.4)*(D.length-12));
  const z=ease((t-4)/.3),w=ease((t-11.2)/3);let s=candele(D,60,mix(62,26.5,w),mix(36,18,w),[mix(3795,3732,z),mix(3820,mix(3820,3890,w),z)],Math.min(n,D.length),1);
  if(t>=4){s=`<line x1="60" x2="1020" y1="${Y(3810.7)}" y2="${Y(3810.7)}" stroke="#93A1B5" stroke-width="3" stroke-dasharray="6 12"/><text x="60" y="${Y(3810.7)-22}" fill="#93A1B5" font-size="34" font-weight="700">prima della Fed: 3.811 $</text>`+s}
  if(t>=5&&t<11.2)s+=etic(X(8)+14,Y(3740)-4,'3.740 $',cl((t-5)/.2));if(t>=15.2)s+=etic(1020,Y(3881.2)-14,'3.881 $',cl((t-15.2)/.2),'end');
  if(t<4)s+=attesa(X(6),t);return s}},
cpi:{data:'Martedì 10 novembre 2026 · oro',musica:'tensione',fonte:F+'Inflazione: BLS, attese Reuters. Quel giorno pesavano anche le parole della Fed. '+E,
 fine:['Non guardare','il numero.'],fine2:['Guarda','cosa si aspettavano.'],
 card:{ora:'07:40',data:'Martedì 10 novembre 2026',img:'2026-11-10-cpi-oggi-fed-dicembre.jpg',t:'CPI alle 14:30: attesi +0,3% e core +0,2% […]'},cal:['martedì 10 novembre','14:30','Inflazione USA (CPI)','attesa +0,3%'],
 scene:[[0,'L’inflazione USA rallenta.\nL’oro sale o scende?','N',fermo(sec(870*60))],[4.2,'Scende.\n−28 $ in 5 minuti.','G',corri(870,875,1.2)],[8.2,'Sì, ma le attese\nerano 0,3%.','N',fermo('14:30')],[13,'Torniamo indietro.','',null],[14.4,'L’attesa era già scritta.','C',null],[19.4,'','FIN',null]],
 num:[['0,6%','settembre',.6,'#3A4D69'],['0,3%','attesa',.3,'#4FB68B'],['0,4%','ottobre',.4,'#F2B83A']],
 grafico(t){const D=DATI.cpi,z=ease((t-4.35)/.25);return candele(D,60,36,24,[4038,4110],t<4.35?21:22,z)+etic(X(21)+30,Y(4080.4)+14,'4.080 $',cl((t-4.6)/.2))+etic(X(21)+30,Y(4052.2)+30,'4.052 $',cl((t-4.6)/.2))}}};
let X,Y,EPI,V;
const etic=(x,y,s,o,a)=>`<text x="${x}" y="${y}" fill="#F4F1E8" font-size="44" font-weight="800" opacity="${o}" text-anchor="${a||'start'}" stroke="#0B1524" stroke-width="10" paint-order="stroke">${s}</text>`;
const attesa=(x,t)=>{const k=.5+.5*Math.cos(t*Math.PI*2);return `<line x1="${x}" x2="${x}" y1="0" y2="800" stroke="#F2B83A" stroke-width="3" stroke-dasharray="10 12" opacity="${.35+.5*k}"/><text x="${x+26}" y="420" fill="#F2B83A" font-size="140" font-weight="850" opacity="${.5+.5*k}">?</text>`};
const riga=(p,n,k)=>`<line x1="60" x2="${60+900*k}" y1="${Y(p)}" y2="${Y(p)}" stroke="#FF6B5C" stroke-width="5" stroke-dasharray="18 12"/><text x="60" y="${Y(p)-20}" fill="#FF8F83" font-size="40" font-weight="750" opacity="${k}">${n}</text>`;
function candele(D,x0,passo,w,[a,b],n,z){X=i=>x0+passo*(i+.5);Y=p=>770-(p-a)/(b-a)*740;const oro=EPI==='fed'?6:D.length-1;let s='';D.slice(0,n).forEach(([h,o,hi,lo,c],i)=>{const u=i===oro;if(i===n-1&&z<1){hi=mix(o,hi,z);lo=mix(o,lo,z);c=mix(o,c,z)}const col=u?'#F2B83A':c>=o?'#4FB68B':'#E0685A',l=Math.max(4,w*.15);s+=`<rect x="${X(i)-l/2}" y="${Y(hi)}" width="${l}" height="${Y(lo)-Y(hi)}" fill="${col}"/><rect x="${X(i)-w/2}" y="${Y(Math.max(o,c))}" width="${w}" height="${Math.max(3,Math.abs(Y(o)-Y(c)))}" fill="${col}"/>`});return s}
window.INFO=e=>({tempi:EP[e].scene.map(s=>s[0]),fine:EP[e].scene.at(-1)[0]+4.8,musica:EP[e].musica,taglio:EP[e].scene.at(-3)[0]});
window.prepara=(e,v)=>{if(EPI===e&&V===v)return;EPI=e;V=v;const p=EP[e],c=p.card,k=p.cal,h=document.querySelectorAll('#fin h1');h[0].innerHTML=p.fine.join('<br>');h[1].innerHTML=p.fine2.join('<br>');h.forEach(x=>x.style.fontSize='112px');$('#fonte').textContent=p.fonte;
 $('#fin p').innerHTML=v==='tt'?'I dati di domani, con l’orario.<u>riskly.trade/dati</u>':'Leggi tutto gratis per 7 giorni.<u>news.riskly.trade</u>';$('#fin small').textContent=(v==='tt'?'Gratis e senza registrazione. ':'Comunicazione promozionale. 7 giorni gratis con registrazione, senza carta; poi 6,99 € al mese se ti abboni. ')+'Contenuto educativo, non è consulenza finanziaria.';
 const riga=(a,b,d)=>`<p><b>${a}</b><span>${b}</span><i>${d}</i></p>`;
 $('#cit').innerHTML=v==='news'&&c.cit?c.cit+`<small>${c.s}</small>`:'';$('#card').style.display=v==='news'&&c.cit?'none':'';
 $('#card').innerHTML=v==='tt'?`<div class="cal"><small>Calendario economico · ${k[0]}</small>${riga(k[1],k[2],k[3])}${k[4]?riga(k[4],k[5],k[6]):''}</div>`:c.img?`<img src="${c.img}"><div><small>Riskly News · uscito alle ${c.ora}</small><b>${c.t}</b></div>`:''};
window.fotogramma=t=>{const p=EP[EPI],S=p.scene;let i=S.length-1;while(S[i][0]>t)i--;const [da,txt,corpo,oro]=S[i],s=t-da,dur=(S[i+1]?S[i+1][0]:da+5)-da;
 const arrivo=V==='tt'?'09:00':p.card.ora;const m=x=>+x.slice(0,2)*60+ +x.slice(3),part=EPI==='fed'?1325:875;let d=p.data;
 if(corpo==='')$('#ora').innerHTML=hm(mix(part,m(arrivo),ease(s/dur)));else if(corpo==='C'||corpo==='FIN'){$('#ora').textContent=arrivo;if(V==='news')d=p.card.data}else $('#ora').innerHTML=oro(s/dur,s);
 $('#data').textContent=d;const T=$('#t');if(corpo!=='FIN'){T.textContent=txt;T.style.fontSize=txt.length>34?'88px':'';T.style.transform=i?`translateY(${(1-ease(s/.25))*26}px)`:''}
 const app=(q,si)=>{const e=$(q);e.style.opacity=si?(i?cl(s/.2):1):0;e.style.transform=si&&i?`translateY(${(1-ease(s/.35))*40}px)`:''};
 $('#g').innerHTML=corpo==='G'?p.grafico(t):'';app('#card',corpo==='C'||corpo==='FIN');app('#cit',corpo==='C'||corpo==='FIN');if(corpo==='FIN')['#card','#cit'].forEach(q=>{$(q).style.opacity=1;$(q).style.transform=''});
 if(corpo==='N'){const primo=i===0,N=p.num.filter((_,j)=>!(primo&&j===1)),mx=Math.max(...N.map(x=>Math.abs(x[2])));$('#num').innerHTML=N.map(([b,l,v,c],j)=>{const k=primo?1:ease((s-.25*j)/.4),H=Math.max(6,Math.abs(v)/mx*400*k);return `<div style="opacity:${k}"><b style="color:${c==='#3A4D69'?'#F4F1E8':c}">${b}</b><i style="height:${H}px;background:${c}${v<0?`;position:relative;top:${H}px;border-radius:0 0 10px 10px`:''}"></i><span style="${v<0?`position:relative;top:${H}px`:''}">${l}</span></div>`}).join('')}else $('#num').innerHTML='';
 $('#s').style.background=corpo==='G'&&i&&S[i-1][3]&&i===1&&s<.09?'#F4F1E8':'';
 const f=S.at(-1)[0];$('#fin').style.opacity=cl((t-f)/.18);$('#fin h1+h1').style.opacity=cl((t-f-.9)/.2);$('#fin p').style.opacity=cl((t-f-1.8)/.2)};
// Fonti: articoli Riskly News 2026-12-04-dati-payrolls, 2026-12-09-scenari-dati-fed-decisione, 2026-12-09-fed-decisione…, 2026-11-10-cpi-oggi…, 2026-11-10-cpi-dato; prezzi in serie-dati.js.
// TikTok: niente prodotti a pagamento, quindi al posto dell'articolo c'è il calendario gratuito.
