/* Riskly · mondo 3D della home + modelli singoli nelle altre pagine.
   Compila: vedi nuovo/3d/LEGGIMI.md. Espone window.Riskly3D. */
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MODELLI, mat, box, tra, lim, C, notte as accendiNotte } from './modelli.js';

const NOTTE = document.documentElement.classList.contains('notte'); if(NOTTE) accendiNotte();
function alone(colore){ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'), g=x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.42)'); g.addColorStop(.6,'rgba(255,255,255,.09)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,256,256);
  return new T.MeshBasicMaterial({ map:new T.CanvasTexture(c), color:colore, transparent:true, depthWrite:false, blending:T.AdditiveBlending, fog:false }); }
/* studio fotografico: stanza nera con pannelli luminosi lunghi, per i riflessi sul metallo */
function studio(){ const s=new T.Scene(); s.add(new T.Mesh(new T.BoxGeometry(40,24,40),new T.MeshBasicMaterial({color:0x0A1018,side:T.BackSide})));
  [[-13,6,2,1.6,13,.0,9],[14,7,-6,3,11,0,6],[0,11.5,0,16,3,1,5],[5,5,16,1.2,10,2,5],[-6,3,-17,14,.7,2,7]].forEach(([x,y,z,w,h,o,i])=>{ const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(1,.97,.92).multiplyScalar(i),side:T.DoubleSide})); m.position.set(x,y,z); if(o===1) m.rotation.x=Math.PI/2; else if(o===0) m.rotation.y=Math.PI/2; s.add(m); }); return s; }
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
function motore(canvas, alpha){
  const r = new T.WebGLRenderer({ canvas, antialias:true, alpha, powerPreference:'high-performance' });
  r.shadowMap.enabled = !NOTTE; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = NOTTE?T.ACESFilmicToneMapping:T.NeutralToneMapping; r.toneMappingExposure = NOTTE?1.35:.95;
  return r;
}
function luci(s, r){
  const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(NOTTE?studio():new RoomEnvironment(), NOTTE?.015:.04).texture; s.environmentIntensity = .38; pm.dispose();
  const h = new T.HemisphereLight(0xffffff, 0xC9D2DE, 1.15), d = new T.DirectionalLight(0xFFF1D8, 2.3);
  d.castShadow = true; d.shadow.mapSize.set(1536,1536); d.shadow.radius = 5; d.shadow.bias = -.0004; d.shadow.normalBias = .06;
  Object.assign(d.shadow.camera, { left:-9, right:9, top:9, bottom:-9, near:1, far:34 }); s.add(h, d, d.target);
  return { h, d };
}
/* pavimento nero lucido: riflesso sfocato che svanisce nella nebbia */
function lucido(w,h,res){ const m=new Reflector(new T.PlaneGeometry(w,h),{ textureWidth:res, textureHeight:res, clipBias:.002, multisample:0, shader:{ name:'lucido',
  uniforms:{ color:{value:null}, tDiffuse:{value:null}, textureMatrix:{value:null}, fondo:{value:new T.Color(0x070D15)}, vicino:{value:14}, lontano:{value:40} },
  vertexShader:'uniform mat4 textureMatrix; varying vec4 vUv; varying float d; void main(){ vUv=textureMatrix*vec4(position,1.); vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }',
  fragmentShader:'uniform sampler2D tDiffuse; uniform vec3 fondo; uniform float vicino,lontano; varying vec4 vUv; varying float d; void main(){ vec2 u=vUv.xy/vUv.w; vec3 c=vec3(0.); float t=0.; for(int i=-4;i<=4;i++) for(int j=0;j<=0;j++){ float g=exp(-float(i*i)*.16-float(j*j)*.5); c+=min(texture2D(tDiffuse,u+vec2(float(j)*.0022,float(i)*.0026)).rgb,vec3(1.))*g; t+=g; } c=c/t*.44+fondo*1.1; float n=smoothstep(vicino,lontano,d); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fondo,n);\n#include <colorspace_fragment>\n }' } }); const g=m.getReflectionCamera; m.getReflectionCamera=c=>{ const x=g.call(m,c); x.layers.set(0); return x; }; return m; }
const casuale = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ───────── home: un solo mondo, la camera segue lo scorrimento ───────── */
export function mondo(canvas, radice){
  const r = motore(canvas, false), sc = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 120), L = luci(sc, r);
  const giorno = new T.Color(NOTTE?0x070D15:C.carta), notte = new T.Color(NOTTE?0x070D15:C.blu), cielo = giorno.clone(); sc.background = cielo; sc.fog = new T.Fog(cielo, 18, 46);
  const sez = [...radice.querySelectorAll('[data-mondo]')], N = sez.length, PASSO = 19;
  const terra = new T.Mesh(new T.PlaneGeometry(160, PASSO*N+160), NOTTE?new T.MeshBasicMaterial({ color:0x070D15, toneMapped:false }):new T.MeshStandardMaterial({ color:0xF1F1ED, roughness:NOTTE?.88:.95 })); terra.rotation.x = -Math.PI/2; terra.position.set(0,-.17,-PASSO*N/2); terra.receiveShadow = true; sc.add(terra);
  let specchio=null; if(NOTTE){ specchio=lucido(160,PASSO*N+160,innerWidth<700?560:1024); specchio.rotation.x=-Math.PI/2; specchio.position.set(0,-.004,-PASSO*N/2); sc.add(specchio); terra.position.y=-.02; terra.visible=false; }
  /* la regola: una linea d'oro dritta che attraversa tutto */
  if(NOTTE) for(let i=0;i<N-1;i++){ const a=i?-PASSO*i-3.1:12, b=i===N-2?-PASSO*(i+1)-20:-PASSO*(i+1)+3.1, x=box(.03,.01,a-b,'oro',.004); x.position.set(0,.004,(a+b)/2); x.layers.set(1); sc.add(x); }
  else { const regola = box(.16,.1,PASSO*(N+2),'oro',.04); regola.position.set(0,-.12,-PASSO*(N-1)/2); sc.add(regola); }
  /* il mercato: un mare di candele */
  const rnd = casuale(77), piccolo = innerWidth < 700, Q = [];
  const riga = (z0,z1,n,x0,x1)=>{ for(let i=0;i<n;i++){ const s=rnd()<.5?-1:1; Q.push({ x:s*(x0+rnd()*(x1-x0)), z:z0+rnd()*(z1-z0), h:.5+rnd()*1.5, f:rnd()*6.28, k:rnd() }); } };
  riga(NOTTE?10:8,NOTTE?-24:-9,piccolo?260:470,NOTTE?2.7:.8,17); riga(-PASSO*(N-1)+5,-PASSO*(N-1)-(NOTTE?24:14),piccolo?230:440,NOTTE?3.4:.8,17);
  /* versione seria: grafici a candele veri (passeggiata casuale con apertura, massimo, minimo, chiusura) in file parallele */
  if(NOTTE){ Q.length=0; const passo=.62, blocchi=[[13,-30],[-PASSO*(N-1)+13,-PASSO*(N-1)-30]], file=piccolo?4:6;
    blocchi.forEach(([z0,z1])=>{ const n=Math.floor((z0-z1)/passo); for(const lato of [-1,1]) for(let k=0;k<file;k++){ let v=2+k*.55+rnd(), tr=0; const x=lato*((piccolo?2.6:4.4)+k*1.75);
      for(let i=0;i<n;i++){ tr=tr*.86+(rnd()-.5)*.42; const o=v, c=Math.min(5.4+k*.5,Math.max(1.1,v+tr+(rnd()-.5)*.5)); if(c===5.4+k*.5||c===1.1) tr*=-.6; v=c; const a=Math.max(o,c)+rnd()*.34, b=Math.min(o,c)-rnd()*.34;
        Q.push({ x, z:z0-i*passo, vero:1, cy:(o+c)/2, ch:Math.max(Math.abs(c-o),.05), wy:(a+b)/2, wh:a-b, su:c>=o, k:rnd(), f:0 }); } } }); }
  const geoC = new T.BoxGeometry(1,1,1), mC = new T.MeshStandardMaterial({ roughness:NOTTE?.38:.6, metalness:NOTTE?.75:0 });
  const corpi = new T.InstancedMesh(geoC, mC, Q.length), stop = new T.InstancedMesh(geoC, mC, Q.length); corpi.castShadow = corpi.receiveShadow = stop.castShadow = true; corpi.frustumCulled = stop.frustumCulled = false;
  const tinte = (NOTTE?[0x2B3542, 0x2B3542, 0x2B3542, 0xB4BEC9]:[C.blu, 0x2F5479, 0x8FA3BC, 0xC9D3DE]).map(x => new T.Color(x));
  Q.forEach((q,i)=>{ const c = q.vero?tinte[q.su?3:0]:tinte[NOTTE?(q.k<.56?0:q.k<.75?1:q.k<.9?2:3):(q.k<.34?0:q.k<.6?1:q.k<.82?2:3)]; corpi.setColorAt(i,c); stop.setColorAt(i,c); }); sc.add(corpi, stop);
  const m4 = new T.Matrix4(), ps = new T.Vector3(), qt = new T.Quaternion(), sl = new T.Vector3();
  let mareFatto=false;
  function mare(t, zc, su=1){ corpi.visible=stop.visible=su>.02; if(!corpi.visible) return; if(NOTTE){ corpi.scale.y=stop.scale.y=Math.max(su,.02); if(mareFatto) return; mareFatto=true; su=1; } Q.forEach((q,i)=>{ if(!NOTTE && Math.abs(q.z-zc) > 34 && t > .1) return;
      if(q.vero){ m4.compose(ps.set(q.x,q.cy*su,q.z),qt,sl.set(.24,q.ch*su,.24)); corpi.setMatrixAt(i,m4); m4.compose(ps.set(q.x,q.wy*su,q.z),qt,sl.set(.022,q.wh*su,.022)); stop.setMatrixAt(i,m4); return; }
      const y = (NOTTE?q.h*.42:0) + 1.15 + Math.sin(q.x*.42+t*.55)*.8 + Math.sin(q.z*.5-t*.42+q.f*.25)*.65, h = q.h*su*(.75+.25*Math.sin(t*.9+q.f)), yy = Math.max(y*su, h*.75);
      m4.compose(ps.set(q.x,yy,q.z), qt, sl.set(.34,h,.34)); corpi.setMatrixAt(i,m4); m4.compose(ps, qt, sl.set(.05,h*1.55,.05)); stop.setMatrixAt(i,m4); });
    corpi.instanceMatrix.needsUpdate = stop.instanceMatrix.needsUpdate = true; }
  const mod = sez.map((e,i)=>{ const n=e.dataset.mondo; if(!MODELLI[n]) return null; const m=MODELLI[n](); m.g.position.z=-PASSO*i; sc.add(m.g); return m; });

  /* notte: sole d'oro all'orizzonte, alone sotto ogni macchina, polvere, luce di taglio */
  let sole, taglio;
  if(NOTTE){
    sole=new T.Mesh(new T.PlaneGeometry(1,1),alone(0x7E8FA6)); sole.renderOrder=-1; sc.add(sole);
    taglio=new T.PointLight(0xDCE6F2,90,26,1.8); sc.add(taglio);
  }
  /* scritte, anelli e linee non si specchiano */
  if(NOTTE){ cam.layers.enable(1); mod.forEach(m=>m&&m.g.traverse(o=>{ if(o.isSprite||(o.geometry&&o.geometry.type==='TorusGeometry')) o.layers.set(1); })); }
  /* camera di ogni tappa */
  const A = new T.Vector3(), B = new T.Vector3(), tA = new T.Vector3(), tB = new T.Vector3();
  let stretto = false; const MENU=132, alte=[];
  /* sul telefono: spazio libero tra il menu e la scheda di testo */
  const banda=k=>Math.max(170,H-MENU-26-(alte[k]||300));
  function posa(i, p, pos, tg){
    const n = sez[i].dataset.mondo, z = -PASSO*i;
    if(NOTTE&&(n==='apertura'||n==='finale')){ pos.set(0, 2.1+p*.4, z+15-p*8); tg.set(0, 2.9-p*.6, z-8); return; }
    if(n==='apertura'){ pos.set(0, 4.3-p*.9, 15-p*5); tg.set(0, 2.1+p*.2, z-3); return; }
    if(n==='finale'){ pos.set(0, 4.6+p*1.6, z+16-p*3); tg.set(0, 2.1, z-3); return; }
    const a = (i%2?-1:1)*(NOTTE?.62-p*.62:.62-p*.75), d = (stretto&&NOTTE?22.5:17.5)*(!stretto)||stretto?(NOTTE?22.5:17.5)*lim(330/banda(i),1,1.45):NOTTE?16.4:12, y = n==='journal'?6.4:n==='conto'?4.4:4.1-p*.5;
    pos.set(Math.sin(a)*d, y, z+Math.cos(a)*d); tg.set(0, 1.75, z);
  }
  /* percorso continuo: due pose per tappa, unite da una curva morbida (Hermite). K = posizione, mira, lato, giu, fov, aperto, buio */
  const K=new Float64Array(11), QUI=[.2,.8]; let pose=[];
  function posaPiena(i,p){ posa(i,p,A,tA); const a=aperto(i); return [A.x,A.y,A.z,tA.x,tA.y,tA.z,latoDi(i),a?(NOTTE?(stretto?-.16:-.2):stretto?-.22:-.34):(stretto?.5-(MENU+banda(i)/2)/H:-.03),NOTTE&&!a?(stretto?32:25):stretto?40:34,a,sez[i].dataset.notte?1:0]; }
  function tracciato(){ pose=[]; for(let i=0;i<N;i++) for(const p of QUI) pose.push({ s:i+p, v:posaPiena(i,p) }); }
  function strada(x){ const n=pose.length; x=Math.min(pose[n-1].s,Math.max(pose[0].s,x)); let k=0; while(k<n-2&&x>pose[k+1].s) k++;
    const a=pose[k], b=pose[k+1], l=b.s-a.s, u=(x-a.s)/l, z=pose[k-1], y=pose[k+2], u2=u*u, u3=u2*u;
    for(let c=0;c<11;c++){ const d=(b.v[c]-a.v[c])/l, m0=z?tang((a.v[c]-z.v[c])/(a.s-z.s),d):0, m1=y?tang(d,(y.v[c]-b.v[c])/(y.s-b.s)):0;
      K[c]=(2*u3-3*u2+1)*a.v[c]+(u3-2*u2+u)*l*m0+(3*u2-2*u3)*b.v[c]+(u3-u2)*l*m1; } }
  const tang=(a,b)=>a*b<=0?0:2*a*b/(a+b);
  /* i testi entrano ed escono sfumando invece di scorrere via */
  const scritte=sez.map(e=>e.querySelector('.tp-tx')), op=[];
  function testi(R){ if(calmo) return; R.forEach((b,k)=>{ const x=scritte[k]; if(!x||b.bottom<-50||b.top>innerHeight+50) return;
      const en=k===0?1:tra(1-b.top/innerHeight,.62,1), us=k===N-1?1:tra(b.bottom/innerHeight,.62,1.0), o=Math.round(Math.min(en,us)*100)/100; if(op[k]===o) return; op[k]=o;
      x.style.opacity=o; x.style.transform='translate3d(0,'+((1-en)*36-(1-us)*36).toFixed(1)+'px,0)'; x.style.pointerEvents=o<.4?'none':''; }); }
  let W=0,H=0,dpr=1,sx=0,sy=0,mx=0,my=0,vx=0,vy=0,S=0,pos=null,lento=0,ultimo=0,attivo=false,raf=0;
  function misura(forza){ const w=canvas.clientWidth, h=canvas.clientHeight; if(!w||!h||(!forza&&w===W&&h===H)) return; W=w; H=h; stretto=W<900; sez.forEach((e,k)=>{ const x=e.querySelector('.tp-tx'); alte[k]=x?x.offsetHeight:300; }); r.setPixelRatio(dpr=Math.min(devicePixelRatio||1, dpr0)); r.setSize(W,H,false); cam.aspect=W/H; tracciato(); }
  let dpr0 = NOTTE ? 1.5 : piccolo ? 1.6 : 1.75;
  /* dove siamo: sezione attraversata dal centro dello schermo e avanzamento */
  function dove(){ const c=innerHeight/2; let best=0,bd=1e9; const R=sez.map(e=>e.getBoundingClientRect());
    R.forEach((b,i)=>{ const d=c<b.top?b.top-c:c>b.bottom?c-b.bottom:0; if(d<bd){bd=d;best=i;} });
    const b=R[best], alto=best?0:innerHeight/2; const p=lim((c-b.top-alto)/(b.height-alto)); return { i:best, p, vis:R.some(b=>b.bottom>0&&b.top<innerHeight), R }; }
  function quadro(ms){
    raf=0; if(!attivo) return; const dt=Math.min((ms-ultimo)||16,100); 
    const q=dove(); if(!q.vis){ ultimo=ms; raf=requestAnimationFrame(quadro); return; }
    /* se il dispositivo fatica abbassa la qualità, un gradino alla volta */
    if(ultimo && dt>24) lento++; else lento=Math.max(0,lento-.5); ultimo=ms;
    if(lento>14){ lento=0; if(specchio){ sc.remove(specchio); specchio=null; terra.visible=true; } else if(dpr0>1){ dpr0=Math.max(1,dpr0-.25); misura(true); } else if(r.shadowMap.enabled){ r.shadowMap.enabled=false; sc.traverse(o=>{ if(o.material) o.material.needsUpdate=true; }); } }
    const meta=q.i+q.p; S = pos===null||calmo||Math.abs(meta-S)>1.6 ? meta : S+(meta-S)*(1-Math.exp(-dt/170)); pos=1;
    const i=Math.min(N-1,Math.floor(S+1e-6)), p=lim(S-i), t=calmo?2:ms/1000;
    strada(S); const ap=K[9], buio=K[10], lato=K[6];
    vx+=(mx-vx)*(1-Math.exp(-dt/260)); vy+=(my-vy)*(1-Math.exp(-dt/260));
    cam.position.set(K[0]+vx*.6,K[1]-vy*.3,K[2]); tA.set(K[3],K[4],K[5]); cam.fov=K[8]; cam.lookAt(tA);
    cam.setViewOffset(W,H,stretto?0:-W*.21*lato,H*K[7],W,H); cam.updateProjectionMatrix();
    testi(q.R);
    cielo.copy(giorno).lerp(notte,buio); sc.fog.color.copy(cielo); sc.fog.near=(stretto?20:13)+(stretto?-3:4)*ap; sc.fog.far=(stretto?34:28)+ap*(stretto?0:5); terra.material.color.set(NOTTE?0x070D15:0xF1F1ED).lerp(notte,buio); L.h.intensity=1.15-buio*.55; L.d.intensity=2.3-buio*.5; sc.environmentIntensity=.38-buio*.1;
    L.d.target.position.set(0,0,tA.z); L.d.position.set(7,13,tA.z+8);
    mod.forEach((m,k)=>{ if(!m) return; const v=NOTTE?(k-S<1.35&&S-k<1.12):Math.abs(k-S)<1.75; m.g.visible=v; if(v) m.upd(calmo?1:k<i?1:k>i?0:lim((p-.12)/.66),t); });
    mare(t,cam.position.z-12,ap);
    if(NOTTE){ L.h.intensity=.5; L.d.intensity=2.6; sc.environmentIntensity=1.7; const ds=cam.position.distanceTo(tA); sc.fog.near=(ds+3)*(1-ap)+ap*13; sc.fog.far=(ds+21)*(1-ap)+ap*38;
      const sz=30+ap*12; sole.scale.set(sz*1.5,sz*.75,1); sole.position.set(0,1,cam.position.z-46); sole.material.opacity=.16+ap*.2; taglio.position.set(lato>=0?-4:4,3.4,tA.z-4.5); taglio.intensity=70; if(specchio){ specchio.material.uniforms.vicino.value=sc.fog.near-2; specchio.material.uniforms.lontano.value=sc.fog.far-4; } } r.render(sc,cam); if(!calmo||scorre>0) raf=requestAnimationFrame(quadro);
  }
  let scorre=1; const aperto=i=>MODELLI[sez[i].dataset.mondo]?0:1; const latoDi=i=>({ sinistra:1, destra:-1 }[sez[i].dataset.testo]||0);
  const via=()=>{ if(attivo&&!raf) raf=requestAnimationFrame(quadro); };
  addEventListener('resize',()=>{ misura(); via(); }); addEventListener('scroll',()=>{ scorre=calmo?0:1; via(); },{passive:true}); if(calmo) scorre=0;
  addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'&&!calmo){ mx=e.clientX/innerWidth*2-1; my=e.clientY/innerHeight*2-1; } },{passive:true});
  document.addEventListener('visibilitychange',()=>{ ultimo=0; if(document.hidden){ cancelAnimationFrame(raf); raf=0; } else via(); });
  mare(0,0);
  function scalda(){ mod.forEach(m=>{ if(m){ m.g.visible=true; m.upd(1,0); m.g.traverse(o=>{ o.frustumCulled=false; if(o.material&&o.material.map) r.initTexture(o.material.map); }); } }); if(NOTTE) terra.visible=true; r.compile(sc,cam); strada(1.5); cam.position.set(K[0],K[1],K[2]); r.render(sc,cam); if(specchio) terra.visible=false;
    mod.forEach(m=>{ if(m) m.g.traverse(o=>{ o.frustumCulled=true; }); }); }
  let caldo=false;
  return { accendi(x){ if(x===attivo) return; attivo=x; canvas.style.display=x?'block':'none'; if(x){ ultimo=0; pos=null; misura(true); if(!caldo&&W){ caldo=true; scalda(); } via(); } else { cancelAnimationFrame(raf); raf=0; } }, conto(x){ const k=sez.findIndex(e=>e.dataset.mondo==='conto'); if(k>=0) mod[k].imposta(x); via(); }, render:r, prova(x){ strada(x); return [...K]; } };
}

/* ───────── un modello da solo: si gira con il dito o con il mouse ───────── */
export function modello(el, nome, o={}){
  const canvas=document.createElement('canvas'); canvas.setAttribute('aria-hidden','true'); el.appendChild(canvas);
  const r=motore(canvas,true), sc=new T.Scene(), cam=new T.PerspectiveCamera(30,1,.1,60); luci(sc,r).d.position.set(6,12,8); if(NOTTE) sc.environmentIntensity=1.8; r.setClearColor(0,0);
  const m=MODELLI[nome](); sc.add(m.g); let a=o.angolo??-.5, giu=null, W, H, vis=true, raf=0, t0=0;
  const misura=()=>{ W=el.clientWidth; H=el.clientHeight; if(!W||!H) return; r.setPixelRatio(o.dpr||Math.min(devicePixelRatio||1,1.75)); r.setSize(W,H,false); cam.aspect=W/H; const d=Math.max(12.6,12.6*1.28/cam.aspect); cam.position.set(0,d*.36,d*.95); cam.lookAt(0,1.75,0); cam.updateProjectionMatrix(); };
  const disegna=(p,t)=>{ m.g.rotation.y=a; m.upd(p,t); r.render(sc,cam); };
  function q(ms){ raf=0; if(!vis||!el.isConnected) return; if(!W||W!==el.clientWidth||H!==el.clientHeight) misura(); if(W&&H){ t0=t0||ms; const s=(ms-t0)/1000, c=s%9; if(!giu) a+=.0016; disegna(c<6.5?c/6.5:c<8.3?1:1-(c-8.3)/.7,s); } raf=requestAnimationFrame(q); }
  misura();
  if(o.fermo!==undefined||calmo){ disegna(o.fermo??1,0); return { canvas, disegna, misura }; }
  new IntersectionObserver(e=>{ vis=e[0].isIntersecting&&!document.hidden; if(vis&&!raf) raf=requestAnimationFrame(q); }).observe(el);
  el.style.cursor='grab'; el.style.touchAction='pan-y';
  el.addEventListener('pointerdown',e=>{ giu=e.clientX; el.setPointerCapture(e.pointerId); el.style.cursor='grabbing'; }); el.addEventListener('pointermove',e=>{ if(giu!==null){ a+=(e.clientX-giu)*.008; giu=e.clientX; } });
  ['pointerup','pointercancel'].forEach(x=>el.addEventListener(x,()=>{ giu=null; el.style.cursor='grab'; }));
  return { canvas };
}
