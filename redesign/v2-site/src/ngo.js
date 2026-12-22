(function(){
  var V=window.V;V.start();
  var t=V.t||function(s){return s};
  var f=document.getElementById('ngoform');if(!f)return;
  /* same rule as src/lib/website.ts: a real web address, not "none" or "n/a" */
  var PH=/^(none|n\/?a|na|nil|null|no|nope|not yet|no website|-+|\.+|x+|test|asdf)$/i;
  function site(v){
    v=(v||'').trim();if(!v||PH.test(v)||/\s/.test(v))return null;
    var u;try{u=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v)?v:'https://'+v)}catch(e){return null}
    if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
    if(!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(u.hostname.toLowerCase()))return null;
    return u.toString().replace(/\/$/,'');
  }
  var E=f.elements,siteIn=E.site,err=document.getElementById('ngo-site-err'),st=f.querySelector('.gb-status');
  /* an empty website is fine; a placeholder like "none" counts as empty */
  function siteOk(){var v=siteIn.value.trim();return !v||PH.test(v)||!!site(v)}
  function siteBad(on){siteIn.setAttribute('aria-invalid',on?'true':'false');err.hidden=!on;if(on)siteIn.setAttribute('aria-describedby','ngo-site-err');else siteIn.removeAttribute('aria-describedby')}
  siteIn.addEventListener('blur',function(){siteBad(!siteOk())});
  siteIn.addEventListener('input',function(){if(siteIn.getAttribute('aria-invalid')==='true'&&siteOk())siteBad(false)});
  /* FCRA, 12A and 80G only apply in India */
  function india(){return /^\s*(india|bharat|भारत)\s*$/i.test(E.country.value)}
  function sync(){var on=india();f.querySelectorAll('[data-india]').forEach(function(el){el.hidden=!on})}
  E.country.addEventListener('input',sync);sync();
  function say(msg,cls){st.textContent=t(msg);st.className='gb-status'+(cls?' '+cls:'')}
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var need=['name','email','brand','country','city','about','selection','needs'].concat(india()?['fcra']:[]),miss=need.filter(function(k){return !E[k].value.trim()});
    need.forEach(function(n){E[n].setAttribute('aria-invalid',miss.indexOf(n)>-1?'true':'false')});
    if(miss.length){say('Please fill in every required field.','bad');E[miss[0]].focus();return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(E.email.value.trim())){E.email.setAttribute('aria-invalid','true');say('Enter a valid email address.','bad');E.email.focus();return}
    if(!siteOk()){siteBad(true);say('');siteIn.focus();return}
    var v=function(n){return E[n].value.trim()};
    var tax=[].slice.call(f.querySelectorAll('input[name="tax"]:checked')).map(function(i){return i.value});
    var data={kind:'nonprofit',source:'join',name:v('name'),email:v('email'),phone:v('phone'),brand:v('brand'),site:site(v('site'))||'',
      country:v('country'),city:v('city'),people:v('people'),about:v('about'),selection:v('selection'),charity_id:v('charity_id'),needs:v('needs'),can_receive:E.can_receive.value,
      lang:V.lang||'en',website:E.website.value};
    if(india()){data.fcra=E.fcra.value;data.tax=tax}
    say('Sending…');
    fetch('/api/site/giveback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().catch(function(){return {ok:false}})})
      .then(function(j){
        if(j&&j.ok){f.classList.add('sent');say('Thank you. We have your application and will reply within two working days.','ok');if(V.track)V.track('Give-back Join',{kind:'nonprofit',source:'join',india:india()?'yes':'no'})}
        else say((j&&j.error)||'That did not go through. Please try again, or email hello@vybd.ai.','bad');
      })
      .catch(function(){say('That did not go through. Please try again, or email hello@vybd.ai.','bad')});
  });
})();
