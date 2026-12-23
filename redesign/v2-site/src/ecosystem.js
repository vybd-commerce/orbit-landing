(function(){
  var V=window.V;V.start();
  var t=V.t||function(s){return s};
  var API='/api/site/ecosystem',SITE='https://www.vybd.ai';
  var track=function(n,p){if(V.track)V.track(n,p||{})};

  /* ---- referral code from the link (?ref=), kept for the sign-up ---- */
  var ref=null;
  try{ref=(new URLSearchParams(location.search).get('ref')||'').toLowerCase();if(!/^[a-z0-9]{6,16}$/.test(ref))ref=null}catch(e){}
  if(ref){
    fetch(API+'?ref='+encodeURIComponent(ref)).then(function(r){return r.ok?r.json():null}).then(function(j){
      if(!j||!j.company)return;
      var p=document.getElementById('eco-invited');p.textContent='';
      p.appendChild(document.createTextNode(t('Invited by')+' '));
      var b=document.createElement('b');b.textContent=j.company;p.appendChild(b);
      p.appendChild(document.createTextNode('. '+t("When you join, they're credited for the referral.")));
      p.hidden=false;
    }).catch(function(){});
  }

  /* ---- the logo wall ---- */
  var wall=document.getElementById('ew-wall'),GOLDEN=Math.PI*(3-Math.sqrt(5)),partners=[],mine=null;
  var PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  function initials(s){return (s.replace(/[^\p{L}\p{N} ]/gu,'').split(' ').filter(Boolean).slice(0,2).map(function(w){return w[0].toUpperCase()}).join(''))||'•'}
  function drawWall(){
    if(!wall)return;
    var list=(mine?[mine]:[]).concat(partners),small=innerWidth<700;
    var ghosts=list.length<12?(small?5:8):3,total=list.length+ghosts;
    var w=wall.clientWidth||1000,size=Math.round(Math.max(small?48:56,Math.min(small?84:112,(small?360:680)/Math.sqrt(total+1)*(w/(small?360:1100)))));
    wall.innerHTML='';
    for(var i=0;i<total;i++){
      var r=Math.sqrt((i+.5)/total)*(small?40:43),a=i*GOLDEN,seed=Math.sin(i*12.9898)*43758.5453,rnd=seed-Math.floor(seed);
      var li=document.createElement('li');li.className='ew-tile';
      li.style.cssText='left:'+(50+r*Math.cos(a)*(small?1:.92))+'%;top:'+(50+r*Math.sin(a))+'%;--ew-size:'+size+'px;--ew-dur:'+(6+rnd*6)+'s;--ew-delay:'+(-rnd*8)+'s;--ew-dx:'+((rnd-.5)*16)+'px;--ew-dy:'+((.5-((rnd*7)%1))*16)+'px';
      var p=list[i];
      if(p){
        if(p.mine)li.classList.add('ew-mine');
        li.tabIndex=0;
        var img=document.createElement('img');img.alt='';img.loading='lazy';img.src=p.logo;
        img.onerror=function(){var s=document.createElement('span');s.className='ew-initials';s.setAttribute('aria-hidden','true');s.textContent=initials(this.parentNode.dataset.name);this.replaceWith(s)};
        li.dataset.name=p.company;li.appendChild(img);
        var n=document.createElement('span');n.className='ew-name';n.textContent=p.mine?p.company+' · '+t('going live soon'):p.company;li.appendChild(n);
      }else{
        li.classList.add('ew-ghost');
        var g=i-list.length,inner=PLUS+'<span class="ew-ghost-text">'+t('Your logo')+'</span>';
        if(g===0){li.innerHTML='<a href="#join" aria-label="'+t('Add your logo: join the ecosystem')+'">'+inner+'</a>'}
        else{li.innerHTML=inner;li.setAttribute('aria-hidden','true')}
      }
      wall.appendChild(li);
    }
  }
  /* tap a logo to see its name (hover and focus do it too) */
  if(wall)wall.addEventListener('click',function(e){var li=e.target.closest('.ew-tile:not(.ew-ghost)');wall.querySelectorAll('.on').forEach(function(x){if(x!==li)x.classList.remove('on')});if(li)li.classList.toggle('on')});
  function heading(count){
    var full=count>=3,e=document.querySelector('[data-wall-empty]'),f=document.querySelector('[data-wall-full]');
    if(!e||!f)return;e.hidden=full;f.hidden=!full;
    if(full){var n=f.querySelector('[data-wall-n]');n.setAttribute('data-to',count);V.count(n)}
  }
  var count=0;
  fetch(API,{headers:{accept:'application/json'}}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(d&&Array.isArray(d.partners)){partners=d.partners;count=+d.count||0;heading(count);drawWall()}
  }).catch(function(){});
  drawWall();
  var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(drawWall,200)});

  /* ---- ask your AI ---- */
  var AUD={
    partner:['I work with brands that sell in or into the US','help me decide whether to join the Vybd Ecosystem referral program, then help me sign up. Ask me about my business first.'],
    brand:['I want to sell my brand in the US','help me work out whether and how to take my brand to the US with Vybd. Ask me about my products first.'],
    investor:["I'm looking at Vybd as a company",'give me a clear summary of what Vybd does, what it\'s building and what proof it shows.'],
    press:["I'm writing about Vybd",'brief me on Vybd for a story: the one-line pitch, the angles and who to contact.']
  };
  var promptEl=document.getElementById('eco-prompt'),aud='partner';
  function prompt(){var a=AUD[aud];return a[0]+'. Read '+SITE+'/agents/'+aud+'.md and '+a[1]}
  function syncAsk(){
    var p=prompt(),q=encodeURIComponent(p);promptEl.textContent=p;
    document.getElementById('eco-claude').href='https://claude.ai/new?q='+q;
    document.getElementById('eco-gpt').href='https://chatgpt.com/?q='+q;
    var b=document.getElementById('eco-brief');b.href=SITE+'/agents/'+aud+'.md';b.textContent='/agents/'+aud+'.md';
  }
  if(promptEl){
    syncAsk();
    document.querySelectorAll('input[name=aud]').forEach(function(r){r.addEventListener('change',function(){aud=r.value;syncAsk()})});
    document.getElementById('eco-claude').addEventListener('click',function(){track('Ecosystem Ask AI',{audience:aud,via:'claude'})});
    document.getElementById('eco-gpt').addEventListener('click',function(){track('Ecosystem Ask AI',{audience:aud,via:'chatgpt'})});
  }
  function copyText(text,btn,label){
    var lab=btn.querySelector('span')||btn,done=function(ok){lab.textContent=t(ok?'Copied':'Select and copy');setTimeout(function(){lab.textContent=t(label)},2000)};
    try{navigator.clipboard.writeText(text).then(function(){done(true)},function(){done(false)})}catch(e){done(false)}
  }
  var cp=document.getElementById('eco-copyp');
  if(cp)cp.addEventListener('click',function(){copyText(prompt(),cp,'Copy prompt');track('Ecosystem Ask AI',{audience:aud,via:'copy'})});
  var rb=document.querySelector('[data-robots]');if(rb)rb.addEventListener('click',function(){track('Ecosystem Robots Join')});

  /* ---- sign-up ---- */
  var f=document.getElementById('ecoform');if(!f)return;
  var E=f.elements,st=f.querySelector('.eco-status');
  /* same rule as src/lib/website.ts: a real web address, not "none" or "n/a" */
  var PH=/^(none|n\/?a|na|nil|null|no|nope|not yet|no website|-+|\.+|x+|test|asdf)$/i;
  function site(v){
    v=(v||'').trim();if(!v||PH.test(v)||/\s/.test(v))return null;
    var u;try{u=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v)?v:'https://'+v)}catch(e){return null}
    if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
    if(!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(u.hostname.toLowerCase()))return null;
    return u.toString().replace(/\/$/,'');
  }
  function phone(v){v=(v||'').trim();if(!/^\+?[\d\s().-]+$/.test(v))return null;var n=v.replace(/\D/g,'').length;return n>=7&&n<=15?v:null}
  function fieldErr(input,errId,on){
    var err=document.getElementById(errId);input.setAttribute('aria-invalid',on?'true':'false');err.hidden=!on;
    if(on)input.setAttribute('aria-describedby',errId);else input.removeAttribute('aria-describedby');
  }
  [['site','eco-site-err',site],['phone','eco-phone-err',phone]].forEach(function(x){
    var input=E[x[0]];
    input.addEventListener('blur',function(){fieldErr(input,x[1],input.value.trim()!==''&&!x[2](input.value))});
    input.addEventListener('input',function(){if(input.getAttribute('aria-invalid')==='true'&&x[2](input.value))fieldErr(input,x[1],false)});
  });
  function say(msg,cls){st.textContent=msg?t(msg):'';st.className='eco-status'+(cls?' '+cls:'')}

  /* logo: an upload (shrunk here to 256px) or the website's own icon */
  var upload=null,box=document.getElementById('eco-logo-box'),ph=document.getElementById('eco-logo-ph'),note=document.getElementById('eco-logo-note'),unlogo=document.getElementById('eco-unlogo'),upLab=document.getElementById('eco-up-lab');
  var iconHost=null,iconOk=false;
  function showLogo(src){
    var img=box.querySelector('img');
    if(!src){if(img)img.remove();ph.hidden=false;return}
    if(!img){img=document.createElement('img');img.alt='';box.appendChild(img)}
    img.onerror=function(){if(!upload){iconOk=false;showLogo(null);logoNote()}};
    img.src=src;ph.hidden=true;
  }
  function logoNote(){
    note.textContent=t(upload?'Using the logo you uploaded.':iconOk?'We found this on your website. Not right? Upload a better one.':"Add your website and we'll find it, or upload one.");
    unlogo.hidden=!upload;upLab.textContent=t(upload?'Choose another':'Upload logo');
  }
  function siteIcon(){
    if(upload)return;
    var s=site(E.site.value),host=s?new URL(s).hostname.replace(/^www\./,''):null;
    if(host===iconHost)return;iconHost=host;iconOk=false;
    if(!host){showLogo(null);logoNote();return}
    var src=API+'?icon='+encodeURIComponent(host),probe=new Image();
    probe.onload=function(){if(iconHost!==host||upload)return;iconOk=true;showLogo(src);logoNote()};
    probe.onerror=function(){if(iconHost!==host)return;iconOk=false;showLogo(null);logoNote()};
    probe.src=src;
  }
  E.site.addEventListener('blur',siteIcon);
  function shrink(file){
    return new Promise(function(res,rej){
      if(!/^image\//.test(file.type)||file.size>8e6)return rej(new Error('type'));
      var url=URL.createObjectURL(file),img=new Image();
      img.onload=function(){
        URL.revokeObjectURL(url);
        var w=img.naturalWidth||256,h=img.naturalHeight||256,k=Math.min(1,256/Math.max(w,h)),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        var webp=c.toDataURL('image/webp',.9);res(/^data:image\/webp/.test(webp)?webp:c.toDataURL('image/png'));
      };
      img.onerror=function(){URL.revokeObjectURL(url);rej(new Error('decode'))};
      img.src=url;
    });
  }
  document.getElementById('eco-file').addEventListener('change',function(e){
    var file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return;
    shrink(file).then(function(d){upload=d;showLogo(d);logoNote();say('')},function(){say("That file didn't work as a logo. Try a PNG, JPG or SVG.",'bad')});
  });
  unlogo.addEventListener('click',function(){upload=null;iconHost=null;showLogo(null);siteIcon();logoNote()});

  /* our side is down: open an email with what they typed, so the sign-up still reaches us */
  function mail(d){
    var rows=['company','site','name','title','email','phone','country','us_regions','role','services','about','ref'].map(function(k){return k+': '+(d[k]==null?'':d[k])});
    location.href='mailto:hello@vybd.ai?subject='+encodeURIComponent('Vybd Ecosystem: '+d.company)+'&body='+encodeURIComponent(rows.join('\n'));
  }
  var sending=false;
  f.addEventListener('submit',function(e){
    e.preventDefault();if(sending)return;
    var need=['company','site','name','email','phone','country'],miss=need.filter(function(n){return !E[n].value.trim()});
    need.forEach(function(n){if(n!=='site'&&n!=='phone')E[n].setAttribute('aria-invalid',miss.indexOf(n)>-1?'true':'false')});
    if(miss.length){if(miss.indexOf('site')>-1)E.site.setAttribute('aria-invalid','true');if(miss.indexOf('phone')>-1)E.phone.setAttribute('aria-invalid','true');say('Please fill in every required field.','bad');E[miss[0]].focus();return}
    var s=site(E.site.value);if(!s){fieldErr(E.site,'eco-site-err',true);say('');E.site.focus();return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(E.email.value.trim())){E.email.setAttribute('aria-invalid','true');say('Enter a valid email address.','bad');E.email.focus();return}
    var ph=phone(E.phone.value);if(!ph){fieldErr(E.phone,'eco-phone-err',true);say('');E.phone.focus();return}
    var consent=E.consent.closest('label');
    if(!E.consent.checked){consent.classList.add('bad');say('Please agree to the terms to join.','bad');E.consent.focus();return}
    consent.classList.remove('bad');
    var v=function(n){return E[n].value.trim()};
    var data={company:v('company'),name:v('name'),title:v('title'),email:v('email'),phone:ph,country:v('country'),us_regions:v('us_regions'),site:s,
      role:E.role.value,services:[].slice.call(f.querySelectorAll('input[name=services]:checked')).map(function(c){return c.value}),
      about:v('about'),logo:upload,show_logo:E.show_logo.checked,consent:true,ref:ref,lang:V.lang||'en',website:E.website.value};
    var btn=f.querySelector('button[type=submit]');sending=true;btn.disabled=true;say('Sending…');
    var down=false;
    fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){down=r.status>=500;return r.json().catch(function(){return {ok:false}})})
      .then(function(j){
        sending=false;btn.disabled=false;
        if(!(j&&j.ok)){
          say((j&&j.error)||'That did not go through. Please try again, or email hello@vybd.ai.','bad');
          if(down)mail(data);
          if(j&&j.field&&E[j.field]){E[j.field].setAttribute('aria-invalid','true');E[j.field].focus()}
          return;
        }
        track('Ecosystem Join',{role:data.role,services:String(data.services.length),logo:upload?'upload':iconOk?'site':'none',ref:ref?'yes':'no'});
        done(j,data);
      })
      .catch(function(){sending=false;btn.disabled=false;say('That did not go through. Please try again, or email hello@vybd.ai.','bad')});
  });

  function done(j,data){
    var d=document.getElementById('eco-done');
    document.getElementById('eco-mylink').textContent=j.link||'';
    var dash=document.getElementById('eco-dash');
    if(j.dashboard)dash.href=j.dashboard;else dash.parentNode.hidden=true;
    document.getElementById('eco-mailnote').textContent=t(j.emailed?"We've emailed both links to you.":'Bookmark your partner page: the link is your way back in. Lost it? Email hello@vybd.ai.');
    var cl=document.getElementById('eco-copylink');
    cl.addEventListener('click',function(){copyText(j.link,cl,'Copy link');track('Ecosystem Copy Link',{where:'join'})});
    f.hidden=true;d.hidden=false;d.focus();
    if(data.show_logo&&(upload||iconOk)){mine={id:-1,company:data.company,logo:upload||API+'?icon='+encodeURIComponent(iconHost),mine:true};drawWall()}
  }
})();
