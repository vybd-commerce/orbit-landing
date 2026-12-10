(function(){
  var V=window.V;V.start();
  var t=V.t||function(s){return s};
  var f=document.getElementById('gbform');if(!f)return;
  /* same rule as src/lib/website.ts: a real web address, not "none" or "n/a" */
  var PH=/^(none|n\/?a|na|nil|null|no|nope|not yet|no website|-+|\.+|x+|test|asdf)$/i;
  function site(v){
    v=(v||'').trim();if(!v||PH.test(v)||/\s/.test(v))return null;
    var u;try{u=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v)?v:'https://'+v)}catch(e){return null}
    if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
    if(!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(u.hostname.toLowerCase()))return null;
    return u.toString().replace(/\/$/,'');
  }
  var siteIn=f.elements.site,err=document.getElementById('gb-site-err'),st=f.querySelector('.gb-status');
  function siteBad(on){siteIn.setAttribute('aria-invalid',on?'true':'false');err.hidden=!on;if(on)siteIn.setAttribute('aria-describedby','gb-site-err');else siteIn.removeAttribute('aria-describedby')}
  siteIn.addEventListener('blur',function(){siteBad(siteIn.value.trim()!==''&&!site(siteIn.value))});
  siteIn.addEventListener('input',function(){if(siteIn.getAttribute('aria-invalid')==='true'&&site(siteIn.value))siteBad(false)});
  function say(msg,cls){st.textContent=t(msg);st.className='gb-status'+(cls?' '+cls:'')}
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var E=f.elements,miss=['name','email','brand','site'].filter(function(k){return !E[k].value.trim()});
    miss.forEach(function(k){E[k].setAttribute('aria-invalid','true')});
    ['name','email','brand'].forEach(function(k){if(E[k].value.trim())E[k].setAttribute('aria-invalid','false')});
    if(miss.length){say('Please fill in every required field.','bad');E[miss[0]].focus();return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(E.email.value.trim())){E.email.setAttribute('aria-invalid','true');say('Enter a valid email address.','bad');E.email.focus();return}
    var s=site(E.site.value);if(!s){siteBad(true);say('');E.site.focus();return}
    var data={name:E.name.value.trim(),email:E.email.value.trim(),brand:E.brand.value.trim(),site:s,share:E.share.value,today:E.today.value.trim(),lang:V.lang||'en',website:E.website.value};
    say('Sending…');
    fetch('/api/site/giveback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().catch(function(){return {ok:false}})})
      .then(function(j){
        if(j&&j.ok){f.classList.add('sent');say('Thank you. You are on the list, and we will be in touch within two working days.','ok');if(V.track)V.track('Give-back Join',{share:data.share||'unsure'})}
        else say((j&&j.error)||'That did not go through. Please try again, or email hello@vybd.ai.','bad');
      })
      .catch(function(){say('That did not go through. Please try again, or email hello@vybd.ai.','bad')});
  });
})();
