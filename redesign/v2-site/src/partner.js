(function(){
  var V=window.V;V.start();
  var t=V.t||function(s){return s};
  var API='/api/site/ecosystem';
  var q;try{q=new URLSearchParams(location.search)}catch(e){q=null}
  var P=q&&q.get('p'),K=q&&q.get('k');
  var $=function(id){return document.getElementById(id)};
  var LABEL={invited:'Invited',pending:'Pending review',joined:'Joined',declined:'Declined'},CLS={invited:'',pending:'wait',joined:'ok',declined:'no'};
  var data=null;

  function fail(msg){$('pp-load').hidden=true;$('pp-err-t').textContent=t(msg);$('pp-err').hidden=false}
  if(!P||!K){fail("This link is missing part of its address. Open the link from your welcome email, or email hello@vybd.ai and we'll send it again.");return}

  function fmtDate(v){try{return new Date(v).toLocaleDateString(V.lang&&V.lang!=='en'?V.lang:'en-US',{month:'short',day:'numeric',year:'numeric'})}catch(e){return ''}}

  function render(){
    var p=data.partner;
    $('pp-h').textContent=p.company;document.title=p.company+' · '+t('Vybd Ecosystem partner page');
    var stage=p.status==='hidden'?'closed':p.onWall?'wall':p.status==='approved'?'approved':'pending';
    var chip=$('pp-chip');
    chip.textContent=t({pending:'Pending review',approved:p.agreement?'Approved':'Approved: agreement next',wall:'On the partner wall',closed:'Closed'}[stage]);
    chip.className='st '+({pending:'wait',approved:'ok',wall:'ok',closed:'no'}[stage]);
    var order=['pending','approved','wall'],at=order.indexOf(stage);
    $('pp-steps').querySelectorAll('li').forEach(function(li,i){li.classList.toggle('done',at>i||stage==='wall'&&i===2);li.classList.toggle('now',at===i&&stage!=='wall')});

    $('pp-mylink').textContent=data.link;
    var msg=t('I use the Vybd Ecosystem to refer brands and get brands referred to us, 2% both ways. You can join here:')+' '+data.link;
    $('pp-mail').href='mailto:?subject='+encodeURIComponent(t('Join me in the Vybd Ecosystem'))+'&body='+encodeURIComponent(msg);
    $('pp-li').href='https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(data.link);
    $('pp-wa').href='https://wa.me/?text='+encodeURIComponent(msg);
    $('pp-inv-note').textContent=t(data.canEmail?"We'll email them an invite from Vybd with your link, and add them to your list.":"We'll add them to your list. Until you're approved, send them your link yourself.");

    ['invited','pending','joined'].forEach(function(k){var b=document.querySelector('[data-n='+k+']');b.textContent=data.counts[k]||0});
    var body=$('pp-rows');body.innerHTML='';
    data.people.forEach(function(x){
      var tr=document.createElement('tr'),a=document.createElement('td'),s=document.createElement('td'),d=document.createElement('td');
      var b=document.createElement('b');b.textContent=x.company||x.email;a.appendChild(b);
      if(x.company&&x.email){var sm=document.createElement('small');sm.textContent=x.email;a.appendChild(sm)}
      var dm=document.createElement('small');dm.className='dm';dm.textContent=fmtDate(x.date);a.appendChild(dm);
      var c=document.createElement('i');c.className='st '+CLS[x.stage];c.textContent=t(LABEL[x.stage]);s.appendChild(c);
      if(x.stage==='invited'&&x.emailed){var e=document.createElement('small');e.textContent=t('Invite emailed');s.appendChild(e)}
      d.className='d';d.textContent=fmtDate(x.date);
      tr.appendChild(a);tr.appendChild(s);tr.appendChild(d);body.appendChild(tr);
    });
    $('pp-empty').hidden=data.people.length>0;
    $('pp-load').hidden=true;$('pp-body').hidden=false;
  }

  function load(){
    return fetch(API+'?p='+encodeURIComponent(P)+'&k='+encodeURIComponent(K),{headers:{accept:'application/json'}})
      .then(function(r){return r.json().catch(function(){return {ok:false}})})
      .then(function(j){if(j&&j.ok){data=j;render()}else fail((j&&j.error)||'Something broke on our side. Please try again in a minute.')})
      .catch(function(){fail('We could not reach Vybd. Check your connection and reload the page.')});
  }
  load();

  var cp=$('pp-copy');
  cp.addEventListener('click',function(){
    var lab=cp.querySelector('span'),done=function(ok){lab.textContent=t(ok?'Copied':'Select and copy');setTimeout(function(){lab.textContent=t('Copy link')},2000)};
    try{navigator.clipboard.writeText(data.link).then(function(){done(true)},function(){done(false)})}catch(e){done(false)}
    if(V.track)V.track('Ecosystem Copy Link',{where:'partner'});
  });

  var f=$('invite'),st=f.querySelector('.pp-msg'),busy=false;
  function say(m,c){st.textContent=m?t(m):'';st.className='pp-msg'+(c?' '+c:'')}
  f.addEventListener('submit',function(e){
    e.preventDefault();if(busy)return;
    var em=f.elements.email.value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){f.elements.email.setAttribute('aria-invalid','true');say('Enter a valid email address.','bad');f.elements.email.focus();return}
    f.elements.email.setAttribute('aria-invalid','false');
    var btn=f.querySelector('button');busy=true;btn.disabled=true;say('Sending…');
    fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'invite',p:P,k:K,email:em,company:f.elements.company.value.trim()})})
      .then(function(r){return r.json().catch(function(){return {ok:false}})})
      .then(function(j){
        busy=false;btn.disabled=false;
        if(!(j&&j.ok)){say((j&&j.error)||'That did not go through. Please try again.','bad');if(j&&j.field==='email')f.elements.email.setAttribute('aria-invalid','true');return}
        f.reset();say(j.emailed?'Added, and we emailed them your invite.':'Added to your list. Send them your link.','ok');
        if(V.track)V.track('Ecosystem Invite',{emailed:j.emailed?'yes':'no'});
        load();
      })
      .catch(function(){busy=false;btn.disabled=false;say('That did not go through. Please try again.','bad')});
  });
})();
