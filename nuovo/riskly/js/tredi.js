/* Riskly · accende il 3D. Il motore (mondo3d.js) si carica solo se serve e dopo il testo. */
(function(){
  var H=document.documentElement, home=document.getElementById('home'), W=null, attesa=null, cv;
  function gl(){ try{ var c=document.createElement('canvas'); return !!(window.WebGL2RenderingContext&&c.getContext('webgl2')); }catch(e){ return false; } }
  var ok=gl(); H.classList.add(ok?'tre-d':'no-3d');
  function motore(){ return attesa||(attesa=new Promise(function(si,no){ var s=document.createElement('script'); s.src='/js/mondo3d.js?v=1'; s.onload=function(){ si(window.Riskly3D); }; s.onerror=no; document.head.appendChild(s); })); }
  function giu(){ H.classList.remove('tre-d','tre-d-on'); H.classList.add('no-3d'); if(cv) cv.style.display='none'; }
  function stato(){ var on=home&&home.classList.contains('on');
    if(on&&!cv){ cv=document.createElement('canvas'); cv.id='mondo'; cv.setAttribute('aria-hidden','true'); document.body.prepend(cv);
      cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); giu(); });
      motore().then(function(R){ W=R.mondo(cv,home); W.accendi(home.classList.contains('on')); W.conto(rischio()); H.classList.add('tre-d-on'); }).catch(giu); }
    else if(W) W.accendi(on);
    document.querySelectorAll('[data-modello]:not([data-fatto])').forEach(function(e){ var pg=e.closest('.page'); if(pg&&!pg.classList.contains('on')) return; e.dataset.fatto=1; motore().then(function(R){ R.modello(e,e.dataset.modello); }).catch(function(){}); });
  }
  if(ok){ if(document.readyState==='complete') setTimeout(stato,30); else addEventListener('load',function(){ setTimeout(stato,30); });
    document.querySelectorAll('.page').forEach(function(p){ new MutationObserver(function(){ if(document.readyState==='complete') stato(); }).observe(p,{attributes:true,attributeFilter:['class']}); }); }
  /* il conto e le dieci perdite */
  var r=document.getElementById('cnR'); function rischio(){ return r?+r.value/100:.02; }
  if(r){ var it=function(x,d){ return x.toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d}); };
    var agg=function(){ var q=rischio(), resta=Math.pow(1-q,10); document.getElementById('cnRo').textContent=(q*100).toLocaleString('it-IT')+'%'; document.getElementById('cnResta').textContent=it(resta*100,1)+'%'; document.getElementById('cnServe').textContent='+'+it((1/resta-1)*100,1)+'%'; if(W) W.conto(q); };
    r.addEventListener('input',agg); agg(); }
})();
