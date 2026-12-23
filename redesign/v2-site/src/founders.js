(function(){
  var V=window.V,$=function(s){return document.getElementById(s)};
  V.start();
  /* the day's work arrives one line at a time */
  if(V.ok)V.once($('fo-w'),function(){V.A.animate($('fo-w').children,{opacity:[0,1],y:[18,0],duration:800,delay:V.A.stagger(260,{start:500}),ease:'outExpo'})},.3);

  /* self-use waitlist */
  var f=$('opwait'),em=$('op-email'),st=$('op-status'),btn=f.querySelector('button');
  function say(msg,cls){st.textContent=msg;st.className='op-status'+(cls?' '+cls:'')}
  em.addEventListener('input',function(){if(em.getAttribute('aria-invalid')==='true'){em.removeAttribute('aria-invalid');say('')}});
  f.addEventListener('submit',function(e){
    e.preventDefault();if(btn.disabled)return;
    var v=em.value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){em.setAttribute('aria-invalid','true');say('Enter an email address, like you@yourbrand.com.','bad');em.focus();return}
    btn.disabled=true;say('Joining…');
    var fail=function(m){btn.disabled=false;say(m||'That did not go through. Try again, or email hello@vybd.ai.','bad')};
    fetch('/api/site/waitlist',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({email:v,product:'ops',source:'founders',website:f.elements.website.value})})
      .then(function(r){return r.json().catch(function(){return {ok:false}})})
      .then(function(j){
        if(!j||!j.ok)return fail(j&&j.error);
        em.value='';em.disabled=true;say('You are on the list. We will email you when it opens.','ok');
        if(V.track)V.track('Self-use Waitlist',{location:'founders'});
      }).catch(function(){fail()});
  });
})();
