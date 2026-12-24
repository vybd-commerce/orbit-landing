import sys,os,json,html as H,re
D=os.path.dirname(os.path.abspath(__file__))
r=lambda p:open(os.path.join(D,'src',p)).read()
LOGO='<svg viewBox="4 4 92 84" aria-hidden="true"><path d="M4 4 L36 4 L50 46 Z" fill="#5FD6BF"/><path d="M4 4 L50 46 L38 88 Z" fill="#1BB59B"/><path d="M96 4 L64 4 L50 46 Z" fill="#7E8AA3"/><path d="M96 4 L50 46 L62 88 Z" fill="#B9C2D3"/><path d="M38 88 L50 46 L62 88 Z" fill="#13987F"/></svg>'
LANG='<label class="lang" title="Language"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12"/></svg><span>EN</span><select aria-label="Language" data-lang><option value="en" lang="en" selected>English</option><option value="zh" lang="zh">中文</option><option value="ko" lang="ko">한국어</option><option value="ja" lang="ja">日本語</option><option value="fr" lang="fr">Français</option><option value="es" lang="es">Español</option></select></label>'
ORBIT='<div class="ft-brand" aria-hidden="true"><div class="ft-orbit"><div class="ft-ring thin"><i class="ft-planet"></i></div><div class="ft-ring thick"></div><span class="ft-mark">Vybd</span></div></div>'
ARR='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>'
LOCAL='--local' in sys.argv
LIBS=['https://cdn.jsdelivr.net/npm/motion@12.43.0/dist/motion.js','https://cdn.jsdelivr.net/npm/animejs@4.4.1/dist/bundles/anime.umd.min.js']
# Search, link-preview and visitor-count tags, for the pages in HEADS (--publish only).
# img: (file in public/, alt). langs: the page has one URL per language (/zh, /ko, ...).
US_IMG=('og-us-v2.png','Vybd. The US is ready for your brand.')
HEADS={
    'index.html':{'path':'/','img':('og-ops.png','Vybd. Keep more of what you sell.')},
    'founders.html':{'path':'/founders','img':('og-founders.png','Vybd for founders. You focus on marketing, we run the rest.')},
    'us.html':{'path':'/us','img':US_IMG,'langs':True},
    'ecosystem.html':{'path':'/ecosystem','img':US_IMG},
    'bayangrom.html':{'path':'/work/bayangrom','img':('og-ops.png','Vybd. Keep more of what you sell.')},
}
def head(title,desc,out):
    if out not in HEADS: return ''
    q=lambda s:s.replace('&','&amp;').replace('"','&quot;')
    c=HEADS[out];o='https://www.vybd.ai';u=o+c['path'];img,alt=c['img'];img=o+'/'+img
    tags='<link rel="icon" type="image/svg+xml" href="/favicon.svg">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="canonical" href="%s">\n<link rel="alternate" type="text/markdown" href="/llms.txt" title="Vybd for AI assistants">\n'%u
    if c.get('langs'):
        for l,h in (('en',c['path']),('zh-CN','/zh'),('ko','/ko'),('ja','/ja'),('fr','/fr'),('es','/es'),('x-default',c['path'])):
            tags+='<link rel="alternate" hreflang="%s" href="%s%s">\n'%(l,o,h)
    for k,v in (('og:title',title),('og:description',desc),('og:type','website'),('og:url',u),('og:site_name','Vybd'),('og:image',img),('og:image:width','1200'),('og:image:height','630'),('og:image:alt',alt)):
        tags+='<meta property="%s" content="%s">\n'%(k,q(v))
    for k,v in (('twitter:card','summary_large_image'),('twitter:title',title),('twitter:description',desc),('twitter:image',img)):
        tags+='<meta name="%s" content="%s">\n'%(k,q(v))
    return tags+'<script defer data-domain="vybd.ai" src="https://plausible.io/js/script.js"></script>\n'
LOCS=['zh','ko','ja','fr','es']
def dicts(src):
    src=re.sub(r'\s+',' ',H.unescape(src))
    out={}
    for l in LOCS:
        p=os.path.join(D,'src','i18n',l+'.json')
        if not os.path.exists(p):continue
        d=json.load(open(p,encoding='utf-8'))
        out[l]={k:v for k,v in d.items() if k in src}
    return 'window.VYBD_I18N='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';'
# English-only pages carry no dictionaries, so a saved language doesn't half-translate them
EN_ONLY='window.VYBD_I18N={};'
EN_PAGES=('index.html','founders.html','bayangrom.html','give-back-join.html','give-back-mou.html')
# <body data-page>: i18n.js picks the page's language URLs from it, and it is the page name in vybd_site_events
NAMES={'index.html':'home','bayangrom.html':'bayangrom','founders.html':'founders','us.html':'us','ecosystem.html':'ecosystem'}
# the give-back MOU: raise the version when its text changes; clear MOU_STATUS once a lawyer has reviewed it
MOU_VERSION='1.0'
MOU_STATUS='Draft, under legal review'
def page(title,desc,body,css,js,out):
    foot=open(os.path.join(D,'src','footer.html')).read()
    if out=='us.html': foot=foot.replace('href="us.html#','href="#')
    if out in ('index.html','founders.html','bayangrom.html'): foot=foot.replace('We help you build a business in America.','You focus on marketing. We run the rest.').replace('<a href="index.html">Vybd Operations</a>','<a href="index.html">Vybd Operations</a><a href="founders.html">Vybd for founders</a>')
    libs=''.join('<script src="%s"></script>'%u for u in LIBS)
    h='<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>%s</title>\n<meta name="description" content="%s">\n<meta name="theme-color" content="#F3F5F1">\n%s<style>\n%s\n%s\n%s\n</style>\n</head>\n<body data-page="%s">\n%s\n%s\n<script>\n%s\n</script>\n<script>\n%s\n</script>\n<script>\n%s\n</script>\n</body>\n</html>\n'%(title,desc,'<!--head-->',r('font.css'),r('common.css'),''.join(r(c) for c in css.split('+')),NAMES.get(out,'social'),r(body).replace('{{FOOTER}}',foot).replace('{{LOGO}}',LOGO).replace('{{MAP}}',open(os.path.join(D,'src','worldmap.txt')).read()).replace('{{USMAP}}',open(os.path.join(D,'src','usmap.txt')).read()).replace('{{ARR}}',ARR).replace('{{LANG}}',LANG).replace('{{ORBIT}}',ORBIT).replace('{{MOU_VERSION}}',MOU_VERSION).replace('{{MOU_STATUS}}',MOU_STATUS),libs,r('common.js')+'\n'+(EN_ONLY if out in EN_PAGES else dicts(title+' '+desc+' '+r(body).replace('{{FOOTER}}',foot)+r(js)+r('common.js')+r('i18n.js')))+'\n'+r('i18n.js'),r('analytics.js'),r(js))
    # askinkind.html and what-is-vybd.html are drafts with no live route, so they stay in dist/
    PUB={'index.html':'home-v2.html','founders.html':'v2/founders.html','us.html':'us-v2.html','social-commerce.html':'v2/social-commerce.html','give-back.html':'v2/give-back.html','give-back-join.html':'v2/give-back-join.html','give-back-mou.html':'v2/give-back-mou.html','ecosystem.html':'v2/ecosystem.html','ecosystem-partner.html':'v2/ecosystem-partner.html','bayangrom.html':'v2/bayangrom.html'}
    if '--publish' in sys.argv and out in PUB:
        # site paths, so links stay on the host being tested
        p=h.replace('href="https://www.vybd.ai/','href="/')
        p=re.sub(r'(?<![\w/])img/(?=[\w-]+\.webp)','/v2/img/',p)
        p=p.replace('href="social-commerce.html','href="/v2/social-commerce').replace('href="askinkind.html','href="/askinkind').replace('href="what-is-vybd.html','href="/what-is-vybd').replace('href="give-back-join.html','href="/give-back/join').replace('href="give-back-mou.html','href="/give-back/mou').replace('href="give-back.html','href="/give-back').replace('href="ecosystem-partner.html','href="/ecosystem/partner').replace('href="ecosystem.html','href="/ecosystem').replace('href="founders.html','href="/founders').replace('href="us.html','href="/us').replace('href="index.html','href="/').replace('href="./"','href="/"')
        pub=os.path.join(D,'..','..','public')
        p=p.replace('<!--head-->',head(title,desc,out)) # after the links are made relative: these stay absolute
        open(os.path.join(pub,PUB[out]),'w').write(p)
    os.makedirs(os.path.join(D,'dist'),exist_ok=True)
    h=h.replace('<!--head-->','')
    open(os.path.join(D,'dist',out),'w').write(h);print(out,len(h))
page('Vybd | Your operations, run for you','We run operations and supply chain for product brands from $1M in sales. Costs typically fall about 10% in the first year, with one fee. You focus on marketing.','ops.html','ops.css','ops.js','index.html')
page('Bayangrom: from zero to a US business in 60 days | Vybd','How Vybd took Bayangrom, an Indian art and apparel brand, to its first US orders in 60 days: customs, three warehouses, 3-day shipping to over 95% of the US, and 22% lower shipping cost per order.','bayangrom.html','ops.css+bayangrom.css','bayangrom.js','bayangrom.html')
page('Vybd for founders | You focus on marketing, we run the rest','AI teammates for founders who run a brand on their own: stock, suppliers, shipping and cash. You approve every payment and order. Join the waitlist.','founders.html','ops.css+founders.css','founders.js','founders.html')
page('Vybd | Build your business in America','Vybd is your US operating partner: the team, technology and infrastructure to enter the US, run your operations and grow.','home.html','home.css','home.js','us.html')
page('Vybd Social-First Ops','Vybd runs inventory, fulfillment, listings and data for brands selling on TikTok Shop, Amazon and DTC. AI agents plus senior operators.','social.html','social.css','social.js','social-commerce.html')
page('Ask In Kind | Vybd','Ask In Kind is Vybd\'s social impact logistics lab: communities post what they need, companies supply the goods, and everyone sees them arrive. Free for everyone.','askinkind.html','askinkind.css','askinkind.js','askinkind.html')
page('What is Vybd | The AI-native operations company for consumer brands','Vybd is the AI-native operations company for consumer brands: demand planning, inventory, sourcing and logistics systems built for your brand, and one operator who owns the result.','whatis.html','whatis.css','whatis.js','what-is-vybd.html')
page('Give back | Vybd','Brands give a share of sales or surplus products. Approved nonprofits receive what they asked for. Vybd moves the goods and tracks every item. Join as a brand or apply as a nonprofit.','giveback.html','giveback.css','giveback.js','give-back.html')
page('Apply as a nonprofit | Vybd give-back program','Nonprofits and NGOs: tell us what you need. Brands in the Vybd give-back program donate products and funds; we ship what you asked for and track it to your door.','ngo.html','giveback.css+ngo.css','ngo.js','give-back-join.html')
page('Give-back partner MOU | Vybd','The Memorandum of Understanding between Vybd Inc. and nonprofits and NGOs in the Vybd give-back program: what each side does, how recipients are chosen and how distribution is checked.','mou.html','giveback.css+mou.css','mou.js','give-back-mou.html')
page('Vybd Ecosystem | Refer brands, get referred, 2% both ways','3PLs, packaging suppliers, customs brokers, market-entry consultants and other partners: refer brands to Vybd and earn 2%, and get brands referred to you on the same terms. Join in 2 minutes.','ecosystem.html','ecosystem.css','ecosystem.js','ecosystem.html')
page('Partner page | Vybd Ecosystem','Your Vybd Ecosystem referral link, the partners you invited and who joined.','partner.html','partner.css','partner.js','ecosystem-partner.html')
