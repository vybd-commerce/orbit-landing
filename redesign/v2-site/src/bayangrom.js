(function(){
  var V=window.V;
  V.start();
  /* the step line, the map and the before-and-after bars draw when they come into view */
  document.querySelectorAll('.bg-track,.bg-map,.op-ship').forEach(function(el){
    V.once(el,function(){el.classList.add('in')},.3);
  });
})();
