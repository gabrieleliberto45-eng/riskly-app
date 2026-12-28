/* Riskly · macchine 3D. Ogni modello: {g, upd(p, t)} con p = avanzamento 0..1. Misure: circa 5 x 4 x 3, base a y=0. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = { carta:0xF6F6F3, blu:0x12263F, blu2:0x2F5479, oro:0xD4AE5A, verde:0x2F9A70, rosso:0xCB4A3C, chiaro:0xE4E8EC };
const M = {};
export function mat(n){
  if(M[n]) return M[n];
  const p = { blu:{color:C.blu,roughness:.5}, blu2:{color:C.blu2,roughness:.55}, oro:{color:0xD9AC4E,roughness:.36,metalness:.3}, verde:{color:C.verde,roughness:.55},
    rosso:{color:C.rosso,roughness:.55}, base:{color:0xEDEEEA,roughness:.9}, grigio:{color:0xB9C2CD,roughness:.7},
    velo:{color:0x8FB3D6,roughness:.15,transparent:true,opacity:.32}, perso:{color:C.rosso,roughness:.6,transparent:true,opacity:.85} }[n];
  return M[n] = new T.MeshStandardMaterial(p);
}
/* versione seria: metalli scuri satinati, oro sottile, spigoli vivi */
let SERIO=false; const f=(giorno,serio)=>SERIO?serio:giorno;
export function notte(){ SERIO=true;
  const v={blu:[0x8391A1,.36,.8],blu2:[0x7C8A9A,.4,.85],oro:[0xDDB45E,.3,.95],verde:[0x6FA08C,.42,.6],rosso:[0xA8473D,.42,.5],base:[0x1A232E,.5,.7],grigio:[0x39434F,.45,.85],perso:[0xA04239,.45,.45],velo:[0xC8A050,.3,.9]};
  for(const k in v){ const m=mat(k); m.color.set(v[k][0]); m.roughness=v[k][1]; m.metalness=v[k][2]; m.transparent=false; m.opacity=1; }
}
/* scritta piccola accanto all'oggetto, sempre rivolta alla camera */
function scritta(righe,h=.42,destra){ const c=document.createElement('canvas'),k=c.getContext('2d'); c.width=512; c.height=64*righe.length+8; righe.forEach((t,i)=>{ k.font=(i?'400 34px':'600 40px')+' "Instrument Sans",Arial,sans-serif'; k.fillStyle=i?'#A9B5C3':'#F1F3F5'; k.textBaseline='middle'; k.textAlign=destra?'right':'left'; k.fillText(t,destra?508:4,34+i*56); });
  const x=new T.CanvasTexture(c); x.colorSpace=T.SRGBColorSpace; x.anisotropy=4; const o=new T.Sprite(new T.SpriteMaterial({map:x,transparent:true,depthWrite:false,fog:true,toneMapped:false})); o.scale.set(h*righe.length*512/c.height,h*righe.length,1); o.center.set(destra?1:0,.5); return o; }
const nota=(g,righe,x,y,z,h,destra)=>{ if(!SERIO) return {material:{}}; const o=scritta(righe,h,destra); o.position.set(x,y,z); g.add(o); return o; };
const G = new Map();
export function box(w,h,d,m,r=.05){ if(SERIO) r=Math.min(r,.014);
  const k=[w,h,d,r].map(x=>x.toFixed(3)).join();
  if(!G.has(k)) G.set(k,new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.1,h/2.1,d/2.1)));
  const x=new T.Mesh(G.get(k),mat(m)); x.castShadow=x.receiveShadow=true; return x;
}
const cil=(r,h,m,s=48)=>{const x=new T.Mesh(new T.CylinderGeometry(r,r,h,s),mat(m));x.castShadow=x.receiveShadow=true;return x};
const palla=(r,m)=>{const x=new T.Mesh(new T.SphereGeometry(r,40,28),mat(m));x.castShadow=true;return x};
const tubo=(pt,r,m)=>{const x=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pt.map(p=>new T.Vector3(...p)),false,'catmullrom',.2),120,r,14),mat(m));x.castShadow=true;return x};
export const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const tra=(p,a,b)=>{const x=lim((p-a)/(b-a));return x*x*(3-2*x)};
const cade=(p,a,b)=>{const x=lim((p-a)/(b-a));return 1-Math.pow(1-x,3)};
const metti=(o,x,y,z)=>{o.position.set(x,y,z);return o};
function candela(corpo,ombra,m,w=f(.42,.24)){const g=new T.Group();g.add(metti(box(w,corpo,w,m,.05),0,0,0),box(f(.07,.022),corpo+ombra,.07,m,.03));return g}
function piano(){const g=new T.Group();if(!SERIO)g.add(metti(cil(3.1,.16,'base',96),0,-.08,0));const o=new T.Mesh(new T.TorusGeometry(3.1,f(.025,.007),10,160),mat('oro'));o.rotation.x=Math.PI/2;g.add(o);return g}
const nuovo=()=>{const g=new T.Group();g.add(piano());return g};

/* il pannello di Riskly Pro come schermo: stessi numeri della simulazione del sito */
function schermo(g){
  const c=document.createElement('canvas'),W=c.width=1360,H=c.height=880,k=c.getContext('2d'),F=' "Instrument Sans",Arial,sans-serif',tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;let u=-1;
  const wr=(t,x,y,p,col='#F1F3F5',a='left')=>{k.font=p+F;k.fillStyle=col;k.textAlign=a;k.fillText(t,x,y)};
  const dis=v=>{k.fillStyle='#0C131C';k.fillRect(0,0,W,H);wr('Riskly Pro',56,86,'600 40px');wr('EUR/USD',W-56,86,'500 32px','#A9B5C3','right');k.fillStyle='#253140';k.fillRect(56,118,W-112,2);
    wr('Lotto calcolato',56,190,'400 30px','#A9B5C3');wr('0,50',56,300,'600 112px');wr('Rischio 1% · stop 20 pip',W-56,190,'400 30px','#A9B5C3','right');wr('100 $',W-56,290,'500 64px','#D3B064','right');
    [['Perdita di oggi','168 $ su 300 $',.56],['Perdite di fila','1 su 3',.333],['Operazioni di oggi','2 su 5',.4]].forEach(([n,t,q],i)=>{const y=400+i*90;wr(n,56,y,'400 28px','#A9B5C3');wr(t,W-56,y,'500 28px','#F1F3F5','right');k.fillStyle='#253140';k.fillRect(56,y+18,W-112,6);k.fillStyle='#C8A050';k.fillRect(56,y+18,(W-112)*q*v,6)});
    k.fillStyle='#2F6A57';k.fillRect(56,700,612,120);k.fillStyle='#7E332D';k.fillRect(692,700,612,120);wr('BUY 0,50',362,776,'600 42px','#fff','center');wr('SELL 0,50',998,776,'600 42px','#fff','center');k.textAlign='left';tx.needsUpdate=true};
  const s=new T.Group();g.add(s);s.position.set(0,1.95,0);s.rotation.x=-.16;s.add(box(4.9,3.25,.07,'blu',.01));
  const v=new T.Mesh(new T.PlaneGeometry(4.78,3.09),new T.MeshBasicMaterial({map:tx,toneMapped:false}));v.position.z=.042;s.add(v);g.add(metti(box(.09,.5,.09,'blu'),0,.25,-.15),metti(box(1.6,.03,.9,'blu'),0,.015,-.15));
  return {g,upd(p){const q=Math.round(tra(p,.1,.7)*60)/60;if(q!==u){u=q;dis(q)}}};
}
export const MODELLI = {
  riskguard(){
    const g=nuovo(), c=[], Y=[3,2.45,1.75,1.05];
    ['verde','rosso','rosso','rosso'].forEach((m,i)=>{const k=candela(.95,.5,m);metti(k,-2.15+i*.74,Y[i],0);g.add(k);c.push(k)});
    const can=new T.Group();for(let i=0;i<6;i++)can.add(metti(box(f(.11,.035),3.3,f(.11,.035),'oro',.05),0,1.65,-1.25+i*.5));
    [.5,1.65,2.9].forEach(y=>can.add(metti(box(f(.15,.045),f(.13,.045),2.75,'oro',.05),0,y,0)));can.position.x=.95;g.add(can);
    [-1.52,1.52].forEach(z=>g.add(metti(box(f(.34,.16),3.9,f(.34,.16),'blu',.06),.95,1.95,z)));g.add(metti(box(f(.4,.16),f(.36,.16),f(3.4,3.2),'blu',.08),.95,3.95,0));
    const q=candela(.95,.5,'grigio');g.add(q);['1ª perdita','2ª perdita','3ª perdita'].forEach((t,i)=>{if(SERIO){const n=scritta([t],.34,1);n.position.set(-.22,-.5,0);c[i+1].add(n)}});nota(g,['Bloccato','fino a mezzanotte'],1.2,4.35,0,.34);
    return {g,upd(p,t){c.forEach((k,i)=>{const s=i?tra(p,.06+i*.13,.17+i*.13):1;k.scale.setScalar(Math.max(s,.001));k.position.y=Y[i]+(1-s)*1.4});
      can.position.y=3.35*(1-cade(p,.56,.68));const a=tra(p,.7,.84),b=Math.sin(lim((p-.84)/.08)*Math.PI)*.14;
      q.scale.setScalar(Math.max(a,.001));metti(q,2.75-a*1.15+b,.85,0)}};
  },
  trademanager(){
    const g=nuovo(), P=[[-2.6,.75],[-1.9,1.35],[-1.45,1.1],[-.7,2.15],[-.25,1.85],[.55,2.95],[1,2.65],[1.75,3.75],[2.5,4.15]], cu=new T.CatmullRomCurve3(P.map(([x,y])=>new T.Vector3(x,y,0)),false,'catmullrom',.15);
    const n=140,geo=new T.TubeGeometry(cu,n,f(.055,.02),12),l=new T.Mesh(geo,mat('blu'));l.castShadow=true;g.add(l);const b=palla(f(.2,.075),f('blu','oro'));g.add(b);
    const tag=nota(g,['Prezzo'],0,0,0,.34);nota(g,['Stop loss'],2.5,2.85,.4,.34);
    const S=[-2.3,-1.35,-.4,.55,1.5].map((x,i)=>{const o=box(f(.92,.9),1,f(1.5,1.1),f('oro','blu'),.05);if(SERIO){const l=box(.9,.03,1.1,'oro');l.userData.lama=1;o.userData.l=l;g.add(l)}o.position.x=x;g.add(o);return [o,[.3,.75,1.3,2.05,2.85][i],x]});
    return {g,upd(p){const u=lim(.04+p*1.05);geo.setDrawRange(0,Math.floor(u*n)*12*6);cu.getPointAt(u,b.position);if(SERIO)tag.position.set(b.position.x-.9,b.position.y+.32,0);
      S.forEach(([o,h,x])=>{const s=.06+tra(b.position.x,x+.25,x+1.1)*(h-.06);o.scale.y=s;o.position.y=s/2;if(o.userData.l)o.userData.l.position.set(x,s+.015,0)})}};
  },
  scalein(){
    const g=nuovo(), B=[], L=[];
    [1.35,2.35,3.35].forEach((y,i)=>{const x=-1.7+i*1.7;const v=box(1.35,f(.07,.02),1.6,'velo',.03);if(SERIO)nota(g,['Take profit '+(i+1)],x-.9,y+.05,0,.34,1);v.castShadow=false;g.add(metti(v,x,y,0));L.push([v,x,y]);
      const b=box(1,.72,1,'blu',.07);g.add(b);B.push([b,x,y]);});
    const fo=box(5.4,SERIO?.02:.05,1.9,'oro',.02);g.add(metti(fo,0,.04,0));
    return {g,upd(p){const d=tra(p,.12,.34);B.forEach(([b,x,y],i)=>{const s=tra(p,.36+i*.15,.54+i*.15);b.position.set(x*d,.44+(y+.4-.44)*s+(1-d)*(i-1)*.73+(1-d)*.72,0);b.material=mat(s>.97&&!SERIO?'verde':'blu');L[i][0].scale.setScalar(.5+.5*d)})}};
  },
  risklycopy(){
    const g=nuovo(), l=1.75, r=v=>l*Math.cbrt(v), M0=box(l,l,l,'oro',.09), a=box(r(.5),r(.5),r(.5),'blu',.08), b=box(r(.2),r(.2),r(.2),'blu',.07);
    g.add(M0,a,b);const t1=box(1,.09,.09,'blu2',.04),t2=box(1,.09,.09,'blu2',.04);if(SERIO){t1.scale.y=t1.scale.z=t2.scale.y=t2.scale.z=.25;t1.material=t2.material=mat('oro')}const e1=nota(g,['1,00 lotti','conto 10.000 €'],-2.1,2.75,0,.34),e2=nota(g,['0,50 lotti','conto 5.000 €'],0,0,0,.34),e3=nota(g,['0,20 lotti','conto 2.000 €'],0,0,0,.34);g.add(t1,t2);
    const asta=(o,x0,z0,x1,z1,y)=>{const dx=x1-x0,dz=z1-z0;o.position.set((x0+x1)/2,y,(z0+z1)/2);o.scale.x=Math.max(Math.hypot(dx,dz),.01);o.rotation.y=-Math.atan2(dz,dx)};
    return {g,upd(p,t){const s=tra(p,.12,.5),y=.35+Math.sin(p*9)*.0;metti(M0,-1.35,l/2+.25,0);
      metti(a,-1.35+2.75*s,l/2+.25,-.95*s);metti(b,-1.35+2.85*s,l/2+.25,1.25*s);asta(t1,-1.35,0,a.position.x,a.position.z,l/2+.25);asta(t2,-1.35,0,b.position.x,b.position.z,l/2+.25);
      const h=tra(p,.55,.72)*(1-tra(p,.86,1)*.0);[M0,a,b].forEach(o=>{o.rotation.y=SERIO?0:h*Math.PI/2});if(SERIO){e2.position.set(a.position.x+.1,2.35,a.position.z);e3.position.set(b.position.x-.55,.2,b.position.z+1.15);e2.material.opacity=e3.material.opacity=h}}};
  },
  risklytrailing(){
    const R=f(.27,.1), g=nuovo(), K=[];if(SERIO)nota(g,['Resta nel trend'],.6,4.55,-1.25,.34);
    [[3,.42],[4,.62],[6,.66]].forEach(([n,h],k)=>{const z=1.25-k*1.25,st=[];for(let i=0;i<n;i++){const y=h*(i+1)*.92,o=box(.74,1,.86,f(['grigio','oro','blu2'][k],['blu','blu','blu'][k]),.04);o.position.set(-2.2+i*.78,0,z);g.add(o);st.push([o,y])}const b=palla(f(.27,.1),f('blu','oro'));g.add(b);K.push([st,b,z,n])});
    return {g,upd(p){const u=p*6.3;K.forEach(([st,b,z,n])=>{const q=lim(u,0,n-1+.001),i=Math.floor(q),f=q-i,y0=st[i][1],y1=(st[i+1]||st[i])[1];
      st.forEach(([o,y],j)=>{const s=.05+tra(u,j-.75,j-.1)*(y-.05);o.scale.y=s;o.position.y=s/2});
      b.position.set(-2.2+(i+f*(i<n-1?1:0))*.78,y0+(y1-y0)*f+Math.sin(f*Math.PI)*.42+R,z)})}};
  },
  'riskly-pro'(){
    const g=nuovo();if(SERIO)return schermo(g);const s=new T.Group();g.add(s);s.position.set(0,1.75,0);s.rotation.x=-.42;
    s.add(box(4.7,3.3,.32,'blu',.14));const bar=[];
    [.92,.3,-.32].forEach((y,i)=>{s.add(metti(box(3.9,.17,.1,'blu2',.05),0,y,.2));const o=box(3.9,.19,.2,'oro',.06);s.add(o);bar.push([o,y,[.56,.3,.34][i]])});
    const buy=box(1.85,.62,.34,'verde',.09),sell=box(1.85,.62,.34,'rosso',.09);s.add(metti(buy,-1.02,-1.08,.3),metti(sell,1.02,-1.08,.3));
    g.add(metti(box(.5,1.2,.5,'blu2',.06),0,.55,-.55));
    return {g,upd(p){bar.forEach(([o,y,v],i)=>{const k=Math.max(v*tra(p,.12+i*.14,.36+i*.14),.02);o.scale.x=k;o.position.set(-1.95+1.95*k,y,.23)});
      const q=Math.sin(lim((p-.68)/.14)*Math.PI);buy.position.z=.3-q*.17;s.rotation.y=Math.sin(p*3.1)*.06}};
  },
  conto(){
    const g=nuovo(), H=3.6, r=box(1.9,1,1.9,'blu',.05), F=[];g.add(r);for(let i=0;i<10;i++){const x=box(1.9,1,1.9,'perso',.02);g.add(x);F.push(x)}nota(g,['Conto'],-1.35,3.95,0,.34);nota(g,['Perso'],1.5,-0,1.7,.34);
    const o={r:.02,n:10};let v=.02;
    return {g,imposta(x){o.r=x},upd(p){v+=(o.r-v)*.12;let y=0;const n=lim(p*1.9)*10;let resta=1;
      F.forEach((f,i)=>{const h=resta*v*H,k=tra(n,i,i+1),da=resta*H-h/2;resta*=1-v*k;f.scale.y=Math.max(h-(SERIO?.03:.012),.004);f.position.set(-1.35+2.7*k,da*(1-k)+(y+h/2)*k+Math.sin(k*Math.PI)*.8,0);f.visible=k>.001;y+=h});
      const hh=resta*H;r.scale.y=hh;r.position.set(-1.35,hh/2,0)}};
  },
  journal(){
    const g=nuovo(), V=[1.1,.6,-.5,1.4,.8, -.7,.9,1.6,-.4,.5, 1.2,-.9,.7,1.9,1.1, .4,1.3,-.6,.9,2.2], B=[];
    V.forEach((v,i)=>{const x=-2+(i%5),z=-1.45+Math.floor(i/5)*.98;g.add(metti(box(.86,f(.08,.03),.84,'base',.03),x,.05,z));const b=box(f(.62,.4),1,f(.62,.4),v>0?'verde':'rosso',.05);g.add(b);b.position.set(x,0,z);B.push([b,Math.abs(v),i])});
    return {g,upd(p){B.forEach(([b,v,i])=>{const s=Math.max(v*cade(p,i*.03,.22+i*.03),.01);b.scale.y=s;b.position.y=s/2+.09})}};
  },
  corsi(){
    const g=nuovo(), B=[11,25,43,67,100].map((v,i)=>{const b=box(.8,1,1.3,i==4?'oro':'blu',.05);b.position.x=-2+i;g.add(b);return [b,v/100*3.7]});
    return {g,upd(p){B.forEach(([b,h],i)=>{const s=Math.max(h*cade(p,i*.12,.35+i*.12),.02);b.scale.y=s;b.position.y=s/2})}};
  }
};
