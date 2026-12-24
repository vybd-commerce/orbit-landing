(function(){
  var V=window.V;
  /* links from before this page was the home: those sections now live on /us */
  if(/^#(who|how|pricing|calc|enterprise|stories|solutions|tower|problem|partner|contact|tier-[a-z]+)$/.test(location.hash)){location.replace('/us'+location.hash);return}
  V.start();

  /* customer logos: one scrolling line. A copy of the list follows the first, so the loop has no gap. */
  var run=document.querySelector('.op-logos-run');
  if(run&&!V.reduce){
    var copy=run.firstElementChild.cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    copy.querySelectorAll('img').forEach(function(im){im.alt=''});
    run.appendChild(copy);run.classList.add('marq');
  }

  /* the outcome under the headline changes every 1.6 seconds. With reduced motion it stays on the first. */
  var tw=document.querySelector('.op-turn-w');
  if(tw&&!V.reduce){
    var words=tw.getAttribute('data-words').split('|'),wi=0;
    setInterval(function(){
      if(document.hidden)return;
      tw.classList.add('out');
      setTimeout(function(){wi=(wi+1)%words.length;tw.textContent=words[wi];tw.classList.remove('out')},200);
    },1600);
  }

  /* charts grow when they come into view (CSS transitions on .in). Without motion they are drawn from the start. */
  document.querySelectorAll('.op-sum,.op-line,.op-map,.op-ship,.op-rates').forEach(function(el){
    V.once(el,function(){el.classList.add('in')},el.classList.contains('op-sum')?.15:.35);
  });
})();
