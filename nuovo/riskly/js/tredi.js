/* Riskly · accende il 3D. Il motore (mondo3d.js) si carica solo se serve e dopo il testo. */
(function(){
  var H=document.documentElement, home=document.getElementById('home'), W=null, attesa=null, cv;
  function gl(){ try{ var c=document.createElement('canvas'); return !!(window.WebGL2RenderingContext&&c.getContext('webgl2')); }catch(e){ return false; } }
  var ok=gl(); H.classList.add(ok?'tre-d':'no-3d');
  function motore(){ return attesa||(attesa=new Promise(function(si,no){ var s=document.createElement('script'); s.src='/js/mondo3d.js?v=1'; s.onload=function(){ si(window.Riskly3D); }; s.onerror=no; document.head.appendChild(s); })); }
  function caratteri(){ try{ return Promise.race([Promise.all(['400','500','600'].map(function(p){ return document.fonts.load(p+' 40px "Instrument Sans"'); })),new Promise(function(ok){ setTimeout(ok,1500); })]); }catch(e){ return Promise.resolve(); } }
  function giu(){ H.classList.remove('tre-d','tre-d-on'); H.classList.add('no-3d'); if(cv) cv.style.display='none'; }
  function stato(){ var on=home&&home.classList.contains('on');
    if(on&&!cv){ cv=document.createElement('canvas'); cv.id='mondo'; cv.setAttribute('aria-hidden','true'); document.body.prepend(cv);
      cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); giu(); });
      Promise.all([motore(),caratteri()]).then(function(v){ var R=v[0]; W=R.mondo(cv,home); W.accendi(home.classList.contains('on')); W.conto(rischio()); H.classList.add('tre-d-on'); }).catch(giu); }
    else if(W) W.accendi(on);
    document.querySelectorAll('[data-modello]:not([data-fatto])').forEach(function(e){ var pg=e.closest('.page'); if(pg&&!pg.classList.contains('on')) return; e.dataset.fatto=1; Promise.all([motore(),caratteri()]).then(function(v){ v[0].modello(e,e.dataset.modello); }).catch(function(){}); });
  }
  if(ok){ if(document.readyState==='complete') setTimeout(stato,30); else addEventListener('load',function(){ setTimeout(stato,30); });
    document.querySelectorAll('.page').forEach(function(p){ new MutationObserver(function(){ if(document.readyState==='complete') stato(); }).observe(p,{attributes:true,attributeFilter:['class']}); }); }
  /* rotella con inerzia nella home: solo mouse e trackpad, sul telefono lo scorrimento è già fluido */
  if(ok&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&matchMedia('(pointer: fine)').matches){
    var meta=0,ora=0,giro=0,prima=0;
    var passo=function(t){ var dt=Math.min(t-(prima||t-16),50); prima=t; if(Math.abs(scrollY-ora)>3){ giro=0; return; } ora+=(meta-ora)*(1-Math.exp(-dt/130)); if(Math.abs(meta-ora)<.5) ora=meta; scrollTo({top:ora,behavior:'instant'}); if(ora!==meta) giro=requestAnimationFrame(passo); else giro=0; };
    addEventListener('wheel',function(e){ if(e.ctrlKey||e.shiftKey||e.defaultPrevented||!H.classList.contains('tre-d-on')||!home.classList.contains('on')||Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
      for(var n=e.target;n&&n!==document.body&&n.nodeType===1;n=n.parentElement){ if(n.scrollHeight>n.clientHeight+4&&/(auto|scroll)/.test(getComputedStyle(n).overflowY)&&n!==H) return; }
      e.preventDefault(); var d=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1); if(!giro){ ora=meta=scrollY; prima=0; } meta=Math.max(0,Math.min(H.scrollHeight-innerHeight,meta+d)); if(!giro) giro=requestAnimationFrame(passo); },{passive:false}); }
  /* il conto e le dieci perdite */
  var r=document.getElementById('cnR'); function rischio(){ return r?+r.value/100:.02; }
  if(r){ var it=function(x,d){ return x.toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d}); };
    var agg=function(){ var q=rischio(), resta=Math.pow(1-q,10); document.getElementById('cnRo').textContent=(q*100).toLocaleString('it-IT')+'%'; document.getElementById('cnResta').textContent=it(resta*100,1)+'%'; document.getElementById('cnServe').textContent='+'+it((1/resta-1)*100,1)+'%'; if(W) W.conto(q); };
    r.addEventListener('input',agg); agg(); }
})();
