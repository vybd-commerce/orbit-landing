(function(){
  var V=window.V;V.start();
  var t=V.t||function(s){return s};
  document.querySelectorAll('[data-print]').forEach(function(b){b.addEventListener('click',function(){if(V.track)V.track('Give-back MOU Print',{});window.print()})});
  /* the signing form shows only on the link we send approved partners */
  var q;try{q=new URLSearchParams(location.search)}catch(e){q=null}
  var sec=document.getElementById('sign');if(!sec||!q||q.get('sign')!=='1')return;
  sec.hidden=false;
  var f=document.getElementById('mouform'),E=f.elements,st=f.querySelector('.gb-status');
  if(q.get('org'))E.org.value=q.get('org');
  if(q.get('email'))E.email.value=q.get('email');
  function say(msg,cls){st.textContent=t(msg);st.className='gb-status'+(cls?' '+cls:'')}
  var norm=function(s){return s.trim().replace(/\s+/g,' ').toLowerCase()};
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var need=['org','reg_no','country','name','title','email','signature'],miss=need.filter(function(k){return !E[k].value.trim()});
    need.forEach(function(n){E[n].setAttribute('aria-invalid',miss.indexOf(n)>-1?'true':'false')});
    if(miss.length){say('Please fill in every field.','bad');E[miss[0]].focus();return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(E.email.value.trim())){E.email.setAttribute('aria-invalid','true');say('Enter a valid email address.','bad');E.email.focus();return}
    if(!E.agree.checked){say('Please confirm you have read the MOU and may sign it.','bad');E.agree.focus();return}
    if(norm(E.signature.value)!==norm(E.name.value)){E.signature.setAttribute('aria-invalid','true');say('Type your full name exactly as above to sign.','bad');E.signature.focus();return}
    var v=function(n){return E[n].value.trim()};
    var data={org:v('org'),reg_no:v('reg_no'),country:v('country'),name:v('name'),title:v('title'),email:v('email'),signature:v('signature'),agree:true,version:f.getAttribute('data-version'),website:E.website.value};
    say('Sending…');
    fetch('/api/site/mou',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().catch(function(){return {ok:false}})})
      .then(function(j){
        if(j&&j.ok){f.classList.add('sent');say('Signed. Thank you. We will countersign and send you a copy within five working days.','ok');if(V.track)V.track('Give-back MOU Signed',{version:data.version})}
        else say((j&&j.error)||'That did not go through. Please try again, or email hello@vybd.ai.','bad');
      })
      .catch(function(){say('That did not go through. Please try again, or email hello@vybd.ai.','bad')});
  });
})();
