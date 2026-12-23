/* Translations for the v2 pages. Dictionaries (window.VYBD_I18N, built from
   i18n/<locale>.json by build.py) are keyed by the English text exactly as it
   renders, whitespace collapsed. V.translate() runs once, before headings are
   split for animation; picking a language saves it and reloads the page. */
(function(){
  var LOCALES=['en','zh','ko','ja','fr','es'],HTML_LANG={en:'en',zh:'zh-CN',ko:'ko',ja:'ja',fr:'fr',es:'es'};
  var V=window.V=window.V||{};
  function cookie(n){var m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m&&m[1]}
  var q=null;try{q=new URLSearchParams(location.search).get('lang')}catch(e){}
  /* language: ?lang=xx (previews), then the URL (/fr is the French home), then the site's vybd_lang cookie */
  var path=(location.pathname.match(/^\/(zh|ko|ja|fr|es)(?:\/us)?\/?$/)||[])[1];
  var loc=[q,path,cookie('vybd_lang')].filter(function(x){return LOCALES.indexOf(x)>-1})[0]||'en';
  var dict=(window.VYBD_I18N||{})[loc]||null;
  if(loc!=='en'&&!dict)loc='en';
  V.lang=loc;
  var norm=function(s){return s.replace(/\s+/g,' ').trim()};
  V.t=function(s){if(window.VYBD_COLLECT&&/[A-Za-z]/.test(s))window.VYBD_COLLECT.push(norm(s));if(!dict)return s;var k=norm(s),o=dict[k];return o==null?s:s.match(/^\s*/)[0]+o+s.match(/\s*$/)[0]};
  V.translate=function(){
    document.documentElement.lang=HTML_LANG[loc];
    document.querySelectorAll('select[data-lang]').forEach(function(s){
      s.value=loc;var lab=s.parentNode.querySelector('span');if(lab)lab.textContent=loc.toUpperCase();
    });
    var C=window.VYBD_COLLECT;
    if(!dict&&!C)return;
    document.querySelectorAll('[role=tab]').forEach(function(b){b.dataset.en=norm(b.textContent)});
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode&&n.parentNode.nodeName;return p==='SCRIPT'||p==='STYLE'||!/[A-Za-z]/.test(n.nodeValue)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}}),n,list=[];
    while((n=w.nextNode()))list.push(n);
    list.forEach(function(n){if(C)C.push(norm(n.nodeValue));var o=V.t(n.nodeValue);if(o!==n.nodeValue)n.nodeValue=o});
    ['alt','aria-label','title','placeholder','aria-valuetext'].forEach(function(a){
      document.querySelectorAll('['+a+']').forEach(function(el){var v=el.getAttribute(a);if(C&&/[A-Za-z]/.test(v))C.push(norm(v));var o=V.t(v);if(o!==v)el.setAttribute(a,o)});
    });
    if(C){C.push(norm(document.title));var m0=document.querySelector('meta[name=description]');if(m0)C.push(norm(m0.content))}
    document.title=V.t(document.title);
    var md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',V.t(md.getAttribute('content')));
  };
  /* language switcher: save the pick, then reload the same page in that language */
  document.addEventListener('change',function(e){
    var s=e.target;if(!s.matches||!s.matches('select[data-lang]'))return;
    var c=s.value;if(c===loc)return;
    try{document.cookie='vybd_lang='+c+'; path=/; max-age=31536000; samesite=lax'}catch(err){}
    if(V.track)V.track('Language Change',{from:loc,to:c});
    /* the US-entry page has one URL per language (/us in English, then /fr, ...). The home page is English
       only, so another language opens the US-entry page. Other pages and previews use ?lang= */
    var site=/(^|\.)vybd\.ai$|vercel\.app$/.test(location.hostname);
    var pg=document.body.getAttribute('data-page'),en=pg==='home'?'/':pg==='us'?'/us':null;
    location.assign(site&&en?(c==='en'?en:'/'+c)+(pg==='us'?location.hash:''):location.pathname+(c==='en'?'':'?lang='+c)+location.hash);
  });
})();
