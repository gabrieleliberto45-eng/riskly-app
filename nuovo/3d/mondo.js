/* Riskly · mondo 3D della home + modelli singoli nelle altre pagine.
   Compila: vedi nuovo/3d/LEGGIMI.md. Espone window.Riskly3D. */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MODELLI, mat, box, tra, lim, C, notte as accendiNotte } from './modelli.js';

const NOTTE = document.documentElement.classList.contains('notte'); if(NOTTE) accendiNotte();
function alone(colore){ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'), g=x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.42)'); g.addColorStop(.6,'rgba(255,255,255,.09)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,256,256);
  return new T.MeshBasicMaterial({ map:new T.CanvasTexture(c), color:colore, transparent:true, depthWrite:false, blending:T.AdditiveBlending, fog:false }); }
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
function motore(canvas, alpha){
  const r = new T.WebGLRenderer({ canvas, antialias:true, alpha, powerPreference:'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .95;
  return r;
}
function luci(s, r){
  const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .38; pm.dispose();
  const h = new T.HemisphereLight(0xffffff, 0xC9D2DE, 1.15), d = new T.DirectionalLight(0xFFF1D8, 2.3);
  d.castShadow = true; d.shadow.mapSize.set(1536,1536); d.shadow.radius = 5; d.shadow.bias = -.0004; d.shadow.normalBias = .06;
  Object.assign(d.shadow.camera, { left:-9, right:9, top:9, bottom:-9, near:1, far:34 }); s.add(h, d, d.target);
  return { h, d };
}
const casuale = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ───────── home: un solo mondo, la camera segue lo scorrimento ───────── */
export function mondo(canvas, radice){
  const r = motore(canvas, false), sc = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 120), L = luci(sc, r);
  const giorno = new T.Color(NOTTE?0x0B1A2E:C.carta), notte = new T.Color(NOTTE?0x0B1A2E:C.blu), cielo = giorno.clone(); sc.background = cielo; sc.fog = new T.Fog(cielo, 18, 46);
  const sez = [...radice.querySelectorAll('[data-mondo]')], N = sez.length, PASSO = 19;
  const terra = new T.Mesh(new T.PlaneGeometry(160, PASSO*N+160), new T.MeshStandardMaterial({ color:0xF1F1ED, roughness:NOTTE?.88:.95 })); terra.rotation.x = -Math.PI/2; terra.position.set(0,-.17,-PASSO*N/2); terra.receiveShadow = true; sc.add(terra);
  /* la regola: una linea d'oro dritta che attraversa tutto */
  const regola = box(.16,.1,PASSO*(N+2),'oro',.04); regola.position.set(0,-.12,-PASSO*(N-1)/2); sc.add(regola);
  /* il mercato: un mare di candele */
  const rnd = casuale(77), piccolo = innerWidth < 700, Q = [];
  const riga = (z0,z1,n,x0,x1)=>{ for(let i=0;i<n;i++){ const s=rnd()<.5?-1:1; Q.push({ x:s*(x0+rnd()*(x1-x0)), z:z0+rnd()*(z1-z0), h:.5+rnd()*1.5, f:rnd()*6.28, k:rnd() }); } };
  riga(NOTTE?10:8,NOTTE?-24:-9,piccolo?260:470,NOTTE?2.7:.8,17); riga(-PASSO*(N-1)+5,-PASSO*(N-1)-(NOTTE?24:14),piccolo?230:440,NOTTE?3.4:.8,17);
  /* di notte il mercato è un canyon: più alto lontano dal centro */
  if(NOTTE) Q.forEach(q=>{ q.h=(1+q.h)*(.5+Math.abs(q.x)*.19); });
  const geoC = new T.BoxGeometry(1,1,1), mC = new T.MeshStandardMaterial({ roughness:.6 });
  const corpi = new T.InstancedMesh(geoC, mC, Q.length), stop = new T.InstancedMesh(geoC, mC, Q.length); corpi.castShadow = corpi.receiveShadow = stop.castShadow = true; corpi.frustumCulled = stop.frustumCulled = false;
  const tinte = (NOTTE?[0x24507F, 0x2FBF86, 0xE8574A, 0x9DB6D3]:[C.blu, 0x2F5479, 0x8FA3BC, 0xC9D3DE]).map(x => new T.Color(x));
  Q.forEach((q,i)=>{ const c = tinte[NOTTE?(q.k<.56?0:q.k<.75?1:q.k<.9?2:3):(q.k<.34?0:q.k<.6?1:q.k<.82?2:3)]; corpi.setColorAt(i,c); stop.setColorAt(i,c); }); sc.add(corpi, stop);
  const m4 = new T.Matrix4(), ps = new T.Vector3(), qt = new T.Quaternion(), sl = new T.Vector3();
  function mare(t, zc, su=1){ corpi.visible=stop.visible=su>.02; if(!corpi.visible) return; Q.forEach((q,i)=>{ if(Math.abs(q.z-zc) > 34 && t > .1) return;
      const y = (NOTTE?q.h*.42:0) + 1.15 + Math.sin(q.x*.42+t*.55)*.8 + Math.sin(q.z*.5-t*.42+q.f*.25)*.65, h = q.h*su*(.75+.25*Math.sin(t*.9+q.f)), yy = Math.max(y*su, h*.75);
      m4.compose(ps.set(q.x,yy,q.z), qt, sl.set(.34,h,.34)); corpi.setMatrixAt(i,m4); m4.compose(ps, qt, sl.set(.05,h*1.55,.05)); stop.setMatrixAt(i,m4); });
    corpi.instanceMatrix.needsUpdate = stop.instanceMatrix.needsUpdate = true; }
  const mod = sez.map((e,i)=>{ const n=e.dataset.mondo; if(!MODELLI[n]) return null; const m=MODELLI[n](); m.g.position.z=-PASSO*i; sc.add(m.g); return m; });

  /* notte: sole d'oro all'orizzonte, alone sotto ogni macchina, polvere, luce di taglio */
  let sole, aloni=[], polvere, taglio;
  if(NOTTE){
    regola.material=new T.MeshBasicMaterial({ color:0xF0C050 });
    sole=new T.Mesh(new T.PlaneGeometry(1,1),alone(0xE0A030)); sole.renderOrder=-1; sc.add(sole);
    mod.forEach((m,k)=>{ if(!m) return; const a=new T.Mesh(new T.PlaneGeometry(15,15),alone(0x9A6A14)); a.rotation.x=-Math.PI/2; a.position.set(0,-.13,-PASSO*k); sc.add(a); aloni[k]=a;
      m.g.traverse(o=>{ if(o.geometry&&o.geometry.type==='TorusGeometry') o.material=new T.MeshBasicMaterial({ color:0xF4C552 }); }); });
    const n=piccolo?350:800, v=new Float32Array(n*3); for(let i=0;i<n;i++){ v[i*3]=(rnd()-.5)*34; v[i*3+1]=rnd()*11; v[i*3+2]=12-rnd()*(PASSO*N+20); }
    polvere=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(v,3)),new T.PointsMaterial({ color:0xFFD98A, size:.06, transparent:true, opacity:.75, blending:T.AdditiveBlending, depthWrite:false })); sc.add(polvere);
    taglio=new T.PointLight(0xFFB640,90,26,1.8); sc.add(taglio);
  }
  /* camera di ogni tappa */
  const A = new T.Vector3(), B = new T.Vector3(), tA = new T.Vector3(), tB = new T.Vector3();
  let stretto = false; const MENU=132, alte=[];
  /* sul telefono: spazio libero tra il menu e la scheda di testo */
  const banda=k=>Math.max(170,H-MENU-26-(alte[k]||300));
  function posa(i, p, pos, tg){
    const n = sez[i].dataset.mondo, z = -PASSO*i;
    if(NOTTE&&(n==='apertura'||n==='finale')){ pos.set(0, 2.3+p*.5, z+15-p*8); tg.set(0, 3.1-p*.6, z-8); return; }
    if(n==='apertura'){ pos.set(0, 4.3-p*.9, 15-p*5); tg.set(0, 2.1+p*.2, z-3); return; }
    if(n==='finale'){ pos.set(0, 4.6+p*1.6, z+16-p*3); tg.set(0, 2.1, z-3); return; }
    const a = (i%2?-1:1)*(NOTTE?1-p*1.35:.62-p*.75), d = stretto?17.5*lim(330/banda(i),1,1.45):NOTTE?11:12, y = n==='journal'?6.4:n==='conto'?4.4:4.1-p*.5;
    pos.set(Math.sin(a)*d, y, z+Math.cos(a)*d); tg.set(0, 1.75, z);
  }
  let W=0,H=0,dpr=1,sx=0,sy=0,mx=0,my=0,vx=0,vy=0,S=0,pos=null,lento=0,ultimo=0,attivo=false,raf=0;
  function misura(){ W=canvas.clientWidth; H=canvas.clientHeight; if(!W||!H) return; stretto=W<900; sez.forEach((e,k)=>{ const x=e.querySelector('.tp-tx'); alte[k]=x?x.offsetHeight:300; }); r.setPixelRatio(dpr=Math.min(devicePixelRatio||1, dpr0)); r.setSize(W,H,false); cam.aspect=W/H; }
  let dpr0 = piccolo ? 1.6 : 1.75;
  /* dove siamo: sezione attraversata dal centro dello schermo e avanzamento */
  function dove(){ const c=innerHeight/2; let best=0,bd=1e9; const R=sez.map(e=>e.getBoundingClientRect());
    R.forEach((b,i)=>{ const d=c<b.top?b.top-c:c>b.bottom?c-b.bottom:0; if(d<bd){bd=d;best=i;} });
    const b=R[best], alto=best?0:innerHeight/2; const p=lim((c-b.top-alto)/(b.height-alto)); return { i:best, p, vis:R.some(b=>b.bottom>0&&b.top<innerHeight), R }; }
  function quadro(ms){
    raf=0; if(!attivo) return; const dt=Math.min((ms-ultimo)||16,100); 
    const q=dove(); if(!q.vis){ ultimo=ms; raf=requestAnimationFrame(quadro); return; }
    /* se il dispositivo fatica abbassa la qualità, un gradino alla volta */
    if(ultimo && dt>30) lento++; else lento=Math.max(0,lento-.5); ultimo=ms;
    if(lento>40){ lento=0; if(dpr0>1){ dpr0=Math.max(1,dpr0-.35); misura(); } else if(r.shadowMap.enabled){ r.shadowMap.enabled=false; sc.traverse(o=>{ if(o.material) o.material.needsUpdate=true; }); } }
    const meta=q.i+q.p; S = pos===null||calmo||Math.abs(meta-S)>1.6 ? meta : S+(meta-S)*(1-Math.exp(-dt/110)); pos=1;
    const i=Math.min(N-1,Math.floor(S+1e-6)), p=lim(S-i), t=calmo?2:ms/1000;
    posa(i,p,A,tA); let lato=latoDi(i), buio=sez[i].dataset.notte?1:0;
    const fuori=.2; let j=-1,w=0; if(p>1-fuori&&i<N-1){ j=i+1; w=.5*tra(p,1-fuori,1); posa(j,0,B,tB); } else if(p<fuori&&i>0){ j=i-1; w=.5*(1-tra(p,0,fuori)); posa(j,1,B,tB); }
    if(j>=0){ A.lerp(B,w); tA.lerp(tB,w); A.y+=w*2.2; lato+=(latoDi(j)-lato)*w; const bj=sez[j].dataset.notte?1:0; buio+=(bj-buio)*w; }
    vx+=(mx-vx)*.05; vy+=(my-vy)*.05; cam.position.copy(A); cam.position.x+=vx*.7; cam.position.y-=vy*.35; 
    cam.fov=stretto?40:34; cam.lookAt(tA);
    const giu0=k=>aperto(k)?(NOTTE?(stretto?-.16:-.2):stretto?-.22:-.34):(stretto?.5-(MENU+banda(k)/2)/H:-.03), giu=giu0(i)+(j>=0?(giu0(j)-giu0(i))*w:0); cam.setViewOffset(W,H,stretto?0:-W*.21*lato,H*giu,W,H);
    cam.updateProjectionMatrix();
    cielo.copy(giorno).lerp(notte,buio); sc.fog.color.copy(cielo); const ap=aperto(i)+(j>=0?(aperto(j)-aperto(i))*w:0); sc.fog.near=(stretto?20:13)+(stretto?-3:4)*ap; sc.fog.far=(stretto?34:28)+ap*(stretto?0:5); terra.material.color.set(NOTTE?0x10253F:0xF1F1ED).lerp(notte,buio); L.h.intensity=1.15-buio*.55; L.d.intensity=2.3-buio*.5; sc.environmentIntensity=.38-buio*.1;
    L.d.target.position.set(0,0,tA.z); L.d.position.set(7,13,tA.z+8);
    mod.forEach((m,k)=>{ if(!m) return; const v=Math.abs(k-S)<1.75; m.g.visible=v; if(v) m.upd(calmo?1:k<i?1:k>i?0:lim((p-.12)/.66),t); });
    mare(t,cam.position.z-12,ap);
    if(NOTTE){ L.h.intensity=.55; L.d.intensity=1.7; sc.environmentIntensity=.3; sc.fog.near=stretto?20:14; sc.fog.far=stretto?44:40;
      const sz=30+ap*12; sole.scale.set(sz*1.5,sz*.75,1); sole.position.set(0,1,cam.position.z-46); sole.material.opacity=.12+ap*.6; taglio.position.set(lato>=0?-4:4,3.4,tA.z-4.5); taglio.intensity=(1-ap)*60;
      polvere.position.y=Math.sin(t*.25)*.5; polvere.position.x=Math.sin(t*.13)*.7; } r.render(sc,cam); if(!calmo||scorre>0) raf=requestAnimationFrame(quadro);
  }
  let scorre=1; const aperto=i=>MODELLI[sez[i].dataset.mondo]?0:1; const latoDi=i=>({ sinistra:1, destra:-1 }[sez[i].dataset.testo]||0);
  const via=()=>{ if(attivo&&!raf) raf=requestAnimationFrame(quadro); };
  addEventListener('resize',()=>{ misura(); via(); }); addEventListener('scroll',()=>{ scorre=calmo?0:1; via(); },{passive:true}); if(calmo) scorre=0;
  addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'&&!calmo){ mx=e.clientX/innerWidth*2-1; my=e.clientY/innerHeight*2-1; } },{passive:true});
  document.addEventListener('visibilitychange',()=>{ ultimo=0; if(document.hidden){ cancelAnimationFrame(raf); raf=0; } else via(); });
  mare(0,0); 
  return { accendi(x){ if(x===attivo) return; attivo=x; canvas.style.display=x?'block':'none'; if(x){ ultimo=0; pos=null; misura(); via(); } else { cancelAnimationFrame(raf); raf=0; } }, conto(x){ const k=sez.findIndex(e=>e.dataset.mondo==='conto'); if(k>=0) mod[k].imposta(x); via(); }, render:r };
}

/* ───────── un modello da solo: si gira con il dito o con il mouse ───────── */
export function modello(el, nome, o={}){
  const canvas=document.createElement('canvas'); canvas.setAttribute('aria-hidden','true'); el.appendChild(canvas);
  const r=motore(canvas,true), sc=new T.Scene(), cam=new T.PerspectiveCamera(30,1,.1,60); luci(sc,r).d.position.set(6,12,8); if(NOTTE){ const x=new T.PointLight(0xFFB640,70,24,1.8); x.position.set(-4,3.5,-4); sc.add(x); } r.setClearColor(0,0);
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
