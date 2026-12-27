/* Serie de videos explicativos, Affonso Odontologia.
   data-som="auto": tenta comecar com som. Se o navegador bloquear, comeca mudo
   e liga o som no primeiro toque na pagina.
   data-som="mudo": comeca mudo, com o aviso "Toque para ouvir". */
(function(){
  var lista=[], escolheuMudo=false;
  var parado=matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator.connection&&navigator.connection.saveData);

  function montar(cx){
    if(cx.__vs) return; 
    var v=cx.querySelector('video'), leg=cx.querySelector('.vs-leg span'), barra=cx.querySelector('.vs-barra'),
        area=cx.querySelector('.vs-area'), bt=cx.querySelector('.vs-mudo');
    if(!v||!area||!bt||!leg||!barra) return;
    var o=cx.__vs={cx:cx,v:v,visivel:false,pausou:false,quer:cx.getAttribute('data-som')==='auto'};
    lista.push(o);

    function pinta(){
      cx.setAttribute('data-estado',v.paused?'parado':'tocando');
      cx.setAttribute('data-som-agora',v.muted?'nao':'sim');
      cx.setAttribute('data-aviso',escolheuMudo?'nao':'sim');
      bt.setAttribute('aria-label',v.muted?'Ligar o som':'Desligar o som');
      area.setAttribute('aria-label',v.paused?'Assistir ao vídeo':(v.muted&&!escolheuMudo?'Ouvir com som, desde o início':'Pausar o vídeo'));
    }
    o.pinta=pinta;
    o.tocar=function(){
      v.muted=!(o.quer&&!escolheuMudo);
      var p=v.play();
      if(p&&p.catch) p.catch(function(e){
        if(e.name!=='NotAllowedError'||v.muted) return pinta();
        v.muted=true;
        if(!o.visivel) return pinta();
        var q=v.play(); if(q&&q.catch) q.catch(pinta);
      });
      pinta();
    };
    o.comSom=function(){
      escolheuMudo=false; o.quer=true; o.pausou=false; v.muted=false;
      try{v.currentTime=0;}catch(e){}
      o.tocar();
    };
    area.addEventListener('click',function(){
      if(v.paused){ o.pausou=false; if(v.ended||!v.currentTime) o.comSom(); else {if(!escolheuMudo)o.quer=true; o.tocar();} }
      else if(v.muted&&!escolheuMudo) o.comSom();
      else { o.pausou=true; v.pause(); }
    });
    bt.addEventListener('click',function(){
      if(v.muted){ if(v.paused||!escolheuMudo) o.comSom(); else {escolheuMudo=false;o.quer=true;v.muted=false;pinta();} }
      else { escolheuMudo=true; v.muted=true; pinta(); }
    });
    ['play','playing','pause','volumechange'].forEach(function(n){v.addEventListener(n,pinta);});
    v.addEventListener('timeupdate',function(){ cx.setAttribute('data-inicio',v.currentTime<3.3?'sim':'nao'); if(v.duration) barra.style.transform='scaleX('+v.currentTime/v.duration+')'; });
    v.addEventListener('ended',function(){
      if(v.muted&&o.visivel){ v.currentTime=0; o.tocar(); } else { o.pausou=true; pinta(); }
    });
    var t=v.textTracks&&v.textTracks[0];
    if(t){ t.mode='hidden'; t.addEventListener('cuechange',function(){
      var c=t.activeCues&&t.activeCues[0]; leg.textContent=c?c.text:'';
    }); }
    olho.observe(cx); pinta();
  }

  // Lado a lado no computador, so o primeiro comeca sozinho
  function outro(o){ return lista.some(function(x){return x!==o&&x.visivel&&!x.v.paused;}); }

  var olho=new IntersectionObserver(function(es){
    // primeiro quem saiu da tela, depois quem entrou
    es.slice().sort(function(a,b){return a.intersectionRatio-b.intersectionRatio;}).forEach(function(e){
      var o=e.target.__vs; if(!o) return;
      o.visivel=e.isIntersecting&&e.intersectionRatio>=.55;
      if(o.visivel){ if(!parado&&!o.pausou&&o.v.paused&&!document.hidden&&!outro(o)) o.tocar(); }
      else if(!o.v.paused) o.v.pause();
    });
  },{threshold:[0,.55]});

  // Nunca dois videos ao mesmo tempo (vale para qualquer video da pagina)
  document.addEventListener('play',function(e){
    document.querySelectorAll('video').forEach(function(v){ if(v!==e.target&&!v.paused) v.pause(); });
  },true);
  document.addEventListener('visibilitychange',function(){
    lista.forEach(function(o){
      if(document.hidden) o.v.pause();
      else if(o.visivel&&!o.pausou&&!parado&&!outro(o)) o.tocar();
    });
  });
  // Primeiro toque em qualquer lugar da pagina liga o som. Links ficam de fora.
  function toque(e){
    var a=e.target;
    if(a.closest&&(a.closest('.vs')||a.closest('a'))) return;
    document.removeEventListener('click',toque,true);
    lista.forEach(function(o){
      if(o.quer&&o.visivel&&o.v.muted&&!escolheuMudo&&!o.v.paused) o.comSom();
    });
  }
  document.addEventListener('click',toque,true);

  function procurar(){ document.querySelectorAll('.vs').forEach(montar); }
  procurar();
  new MutationObserver(procurar).observe(document.documentElement,{childList:true,subtree:true});
})();
