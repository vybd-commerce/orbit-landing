(function(){
  var V=window.V;
  V.start();
  /* the example project's bars fill once it is on screen */
  var p=document.querySelector('.aik-proj');
  if(!p)return;
  if(!V.ok){p.classList.add('in');return}
  V.once(p,function(){setTimeout(function(){p.classList.add('in')},400)},.4);
})();
