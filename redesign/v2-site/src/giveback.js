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
  /* brand or nonprofit: show that side's fields; the page's buttons can preset it */
  function kind(){return f.elements.kind.value}
  function sync(){
    var k=kind(),g=f.elements.give.value;
    f.querySelectorAll('[data-for]').forEach(function(el){el.hidden=el.getAttribute('data-for')!==k});
    f.querySelector('[data-share]').hidden=k!=='brand'||(g!=='sales'&&g!=='both');
    say('');f.querySelectorAll('[aria-invalid="true"]').forEach(function(el){if(el===siteIn)siteBad(false);else el.setAttribute('aria-invalid','false')});
  }
  f.addEventListener('change',function(e){if(e.target.name==='kind'||e.target.name==='give')sync()});
  document.querySelectorAll('a[data-kind]').forEach(function(a){a.addEventListener('click',function(){f.elements.kind.value=a.getAttribute('data-kind');sync()})});
  function say(msg,cls){st.textContent=t(msg);st.className='gb-status'+(cls?' '+cls:'')}
  sync(); /* the browser may have restored a choice on reload */
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var E=f.elements,k=kind(),need=['name','email','brand','site'].concat(k==='nonprofit'?['country','needs']:[]),miss=need.filter(function(k){return !E[k].value.trim()});
    need.forEach(function(n){E[n].setAttribute('aria-invalid',miss.indexOf(n)>-1?'true':'false')});
    if(miss.length){say('Please fill in every required field.','bad');E[miss[0]].focus();return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(E.email.value.trim())){E.email.setAttribute('aria-invalid','true');say('Enter a valid email address.','bad');E.email.focus();return}
    var s=site(E.site.value);if(!s){siteBad(true);say('');E.site.focus();return}
    var v=function(n){return E[n].value.trim()};
    var data={kind:k,name:v('name'),email:v('email'),brand:v('brand'),site:s,lang:V.lang||'en',website:E.website.value};
    if(k==='nonprofit'){data.country=v('country');data.charity_id=v('charity_id');data.needs=v('needs');data.can_receive=E.can_receive.value}
    else{data.give=E.give.value;data.today=v('today');if(data.give==='sales'||data.give==='both')data.share=E.share.value}
    say('Sending…');
    fetch('/api/site/giveback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().catch(function(){return {ok:false}})})
      .then(function(j){
        if(j&&j.ok){f.classList.add('sent');say('Thank you. You are on the list, and we will be in touch within two working days.','ok');if(V.track)V.track('Give-back Join',{kind:k,give:data.give||'-',share:data.share||'-'})}
        else say((j&&j.error)||'That did not go through. Please try again, or email hello@vybd.ai.','bad');
      })
      .catch(function(){say('That did not go through. Please try again, or email hello@vybd.ai.','bad')});
  });
})();
