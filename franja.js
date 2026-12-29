/* Franja de avisos de arriba: pasa sola cada 5 s, con flechas. Los mensajes están en el HTML de cada página. Con animaciones apagadas cambia igual, sin desvanecer (marca.css). */
(function(){
  var f=document.querySelector('.franja'); if(!f) return;
  var m=f.querySelectorAll('.franja-msj'), i=0, t=null;
  function ver(n){ m[i].classList.remove('activo'); i=(n+m.length)%m.length; m[i].classList.add('activo'); }
  function parar(){ clearInterval(t); t=null; }
  function andar(){ if(!t) t=setInterval(function(){ ver(i+1); },5000); }
  f.querySelector('.franja-ant').addEventListener('click',function(){ ver(i-1); parar(); andar(); });
  f.querySelector('.franja-sig').addEventListener('click',function(){ ver(i+1); parar(); andar(); });
  f.addEventListener('mouseenter',parar); f.addEventListener('mouseleave',andar);
  f.addEventListener('focusin',parar); f.addEventListener('focusout',andar);
  andar();
})();
