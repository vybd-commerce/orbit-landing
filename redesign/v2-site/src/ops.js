(function(){
  var V=window.V,$=function(s){return document.getElementById(s)};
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

  /* the outcome under the headline changes every 2.5 seconds. With reduced motion it stays on the first. */
  var tw=document.querySelector('.op-turn-w');
  if(tw&&!V.reduce){
    var words=tw.getAttribute('data-words').split('|'),wi=0;
    setInterval(function(){
      if(document.hidden)return;
      tw.classList.add('out');
      setTimeout(function(){wi=(wi+1)%words.length;tw.textContent=words[wi];tw.classList.remove('out')},350);
    },2500);
  }

  /* before and after. Shares of net sales, from the table under the bar: same, supply chain, team, Vybd, profit.
     Two moves: the operator replaces most of the team cost, then supply chain costs come down and profit grows. */
  var A=[61,26,8,0,5],B=[61,26,2,6,5],C=[61,21.7,2,7,8.3];
  var bar=$('opbar'),segs=bar.children,profit=$('op-profit'),step=$('op-step'),radios=document.querySelectorAll('input[name="op-m"]');
  var at=0,ctl=null,used=false;
  var ease=function(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
  function draw(p){
    at=p;
    var one=p<.5,x=ease(one?p*2:p*2-1),f=one?A:B,t=one?B:C;
    for(var i=0;i<5;i++){
      var v=f[i]+(t[i]-f[i])*x,n=segs[i].querySelector('b');
      segs[i].style.flexGrow=v;if(n)n.textContent=(Math.round(v*10)/10)+'%';
      if(i===2||i===3)segs[i].firstElementChild.style.opacity=v<5?0:1;
      if(i===4)profit.textContent='$'+(Math.round(v*100)*1000).toLocaleString('en-US');
    }
    step.textContent=p===0?'Before Vybd':p<.5?'Your operator joins':p<1?'Your costs come down':'$330,000 more a year';
  }
  function go(to){
    if(ctl){ctl.stop();ctl=null}
    if(!V.ok){draw(to);return}
    ctl=V.M.animate(at,to,{duration:Math.max(.6,Math.abs(to-at)*(to?4.2:1.4)),ease:'linear',onUpdate:draw,onComplete:function(){draw(to)}});
  }
  function pick(v){radios.forEach(function(r){r.checked=r.value===v});go(v==='vybd'?1:0)}
  radios.forEach(function(r){r.addEventListener('change',function(){
    used=true;go(r.value==='vybd'?1:0);
    $('op-say').textContent=r.value==='vybd'?'With Vybd: yearly profit $830,000':'Today: yearly profit $500,000';
    if(V.track)V.track('Margin Toggle',{view:r.value});
  })});
  /* it plays once by itself. With reduced motion it starts on the result. */
  radios.forEach(function(r){r.checked=r.value==='today'});
  if(V.reduce)pick('vybd');
  else V.once(bar,function(){setTimeout(function(){if(!used)pick('vybd')},1500)},.4);
})();
