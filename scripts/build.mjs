import { icon } from '../src/icons.mjs';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { copy, languages, locale, packageNames, heroLines, translatedFaq, contactCopy, imageAlt } from '../src/i18n.mjs';
import { countryCurrency } from '../src/model.mjs';

const read = async path => JSON.parse(await readFile(path,'utf8'));
const demo = process.argv.includes('--demo');
const catalog = await read('config/catalog.json');
const approved = await read('config/prices.json');
const origin = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : '';
const address = process.env.PUBLIC_CONTACT_EMAIL ?? '';
const email = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(address) ? address : '';
const gtm = !demo && /^GTM-[A-Z0-9]+$/.test(process.env.PUBLIC_GTM_ID ?? '') ? process.env.PUBLIC_GTM_ID : '';
const verification = !demo && /^[A-Za-z0-9_-]+$/.test(process.env.PUBLIC_GOOGLE_VERIFICATION ?? '') ? process.env.PUBLIC_GOOGLE_VERIFICATION : '';
const whatsapp = /^\d{8,15}$/.test(process.env.PUBLIC_WHATSAPP ?? '') ? process.env.PUBLIC_WHATSAPP : '';
const reference = demo ? await read('config/internal-myr.json').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return {};
}) : {};
const prices = demo && Object.keys(reference).length ? Object.fromEntries(Object.entries(reference).map(([id,myr]) => [id,myr * 25])) : approved.cents;
const rates = demo ? [['USD',1,4],['VND',10000,1.6]].map(([currency,units,myr]) => ({
  currency,units,myr,source:'Simulated fixture',batch:'demo',active:true,observedAt:new Date().toISOString()
})) : (await read('config/rates.json')).filter(row => row.active === true && row.source === 'Touch ’n Go eWallet');
if (!demo && (!approved.version && Object.keys(prices).length || Object.values(prices).some(value => !Number.isSafeInteger(value) || value <= 0))) {
  throw new Error('Approved prices require a version and positive integer USD cents');
}
const monthlyPlans = ['Starter','Basic','Professional','Business','Enterprise'];
const version = demo ? 'demo' : approved.version;
const indexable = Boolean(origin && !demo && approved.version && catalog.packages.every(item => Number.isSafeInteger(prices[item.id]) && prices[item.id] > 0));
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const money = cents => Number.isSafeInteger(cents) && cents > 0 ? 'US$' + (cents / 100).toFixed(2) : '';
const min = Math.min(...catalog.packages.map(item => prices[item.id]).filter(value => Number.isSafeInteger(value) && value > 0));
const paths = {
  '':'headline',services:'services',about:'about','website-design':'website',
  'e-commerce':'commerce','landing-page':'website','business-website':'website',
  'booking-website':'website',seo:'seo',maintenance:'maintenance',saas:'software',ai:'software',
  portfolio:'work','case-studies':'work',insights:'insights',faq:'faq',contact:'contact',
  quote:'quote',privacy:'privacy',terms:'terms'
};
const category = [
  ['website','website-design','A distinct digital home for your business.','layout'],
  ['commerce','e-commerce','Better shopping experiences, built to sell.','bag'],
  ['seo','seo','Build a stronger foundation for search.','search'],
  ['software','saas','Custom tools, AI and connected workflows.','spark'],
  ['branding','services#branding','A visual identity people remember.','brand'],
  ['maintenance','maintenance','Keep your website healthy and current.','shield']
];
const arrow = '<svg class="arrow" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 13 13 3M5 3h8v8"/></svg>';
const logo = '<svg viewBox="0 0 32 32" width="36" height="36" aria-hidden="true"><path fill="#c8fb76" d="M2 25V8l9-5v17zM12 19l9-5 9 5-9 10zM12 17V3l16 9z"/></svg><span>KitaFold<span class="dot">.</span></span>';
const url = (lang,path='') => '/' + lang + '/' + (path ? path.includes('#') ? path.replace('#','/#') : path + '/' : '');
const flagCodes = {en:'gb',zh:'cn',ms:'my',th:'th',vi:'vn',km:'kh'};
const flag = language => '<img class="flag" src="/flags/'+flagCodes[language]+'.svg" alt="" width="22" height="16">';
const headTitle = { 'website-design':'Website Design', 'landing-page':'Landing Page Design','business-website':'Business Website Design','booking-website':'Booking Website Development','ai':'AI & Automation','saas':'SaaS Development','case-studies':'Case Studies' };

await mkdir('dist',{recursive:true});
await mkdir('dist/flags',{recursive:true});
for (const code of Object.values(flagCodes)) await copyFile('src/flags/'+code+'.svg','dist/flags/'+code+'.svg');
await copyFile('src/flags/LICENSE','dist/flags/LICENSE');
for (const file of ['style.css','app.mjs','model.mjs','icons.mjs','motion.mjs','pavilion.webp']) await copyFile('src/' + file,'dist/' + file);
await writeFile('dist/data.mjs','export default ' + JSON.stringify({catalog,prices,rates,version,demo,contact:{email,whatsapp},countryCurrency,packageNames,gtm}) + ';\n');
const indexEntries = [];
const escapeScript = data => JSON.stringify(data).replaceAll('<','\\u003c');
for (const [lang,t] of Object.entries(copy)) {
  const formCopy = contactCopy[lang];
  const name = item => packageNames[lang]?.[Number(item.id.slice(1)) - 1] ?? item.name;
  const link = (path,label,attrs='') => '<a href="' + url(lang,path) + '" ' + attrs + '>' + label + '</a>';
  const price = (id,kind) => '<strong class="price" data-cents="' + (prices[id] ?? '') + '">' + (money(prices[id]) ? (kind === 'starting' ? t.starting.replace(/Websites from/,'From') + ' ' : '') + money(prices[id]) + (kind === 'monthly' ? ' / mo' : '') : t.custom) + '</strong><small class="estimate"></small>';
  const card = (p,i) => '<article class="plan" data-package="' + p.id + '"><span class="plan-icon">' + icon(['layout','brand','spark','layout','shield','bag','bag'][i % 7]) + '</span><h3>' + name(p) + '</h3>' + price(p.id) + '<div class="plan-meta">' + p.pages + ' ' + t.pages + ' <span>·</span> 1 ' + t.languages + ' <span>·</span> ' + p.revisions + ' ' + t.revisions + '</div><ul>' + p.features.slice(0,3).map(v=>'<li>'+icon('check')+v+'</li>').join('') + '</ul><details><summary>' + t.details + '</summary><ul>' + p.features.slice(3).map(v=>'<li>'+v+'</li>').join('') + '</ul><p>' + (p.exclusions ?? '') + '</p></details>' + link('quote',t.select + ' <span>↗</span>','class="plan-button" data-select="' + p.id + '"') + '</article>';
  const cards = list => '<div class="plans">' + list.map(card).join('') + '</div>';
  const services = group => '<div class="plans">' + catalog.services.filter(p=>p.group===group).map(p=>'<article class="plan"><h3>'+p.name+'</h3>'+price(p.id,p.kind)+'<p>'+p.description+'</p>'+link(p.kind==='starting'?'contact':'quote',t.enquire+' ↗','class="plan-button"')+'</article>').join('') + '</div>';
  const subscriptions = '<div class="subscription-grid">' + monthlyPlans.map((plan,i)=>'<article class="plan"><h3>'+plan+'</h3>'+price('subscription-'+plan.toLowerCase(),'monthly')+'<p>'+(i===4?t.custom:'Coming soon')+'</p></article>').join('')+'</div><p class="subscription-note">Planned 7-day trial. Account, storage, AI and automation limits will be confirmed before subscriptions open.</p>';
  const serviceGrid = '<div class="service-grid">' + category.map(([key,path,desc,mark])=>link(path,'<span class="service-icon">'+icon(mark)+'</span><h3>'+t[key]+'</h3>'+(lang==='en'?'<p>'+desc+'</p>':'')+'<span class="tile-arrow">↗</span>','class="service-tile"')).join('') + '</div>';
  const section = (title,body,id='') => '<section class="wrap section" '+(id?'id="'+id+'"':'')+'><h2>'+title+'</h2>'+body+'</section>';
  const faq = (translatedFaq[lang] ?? [
    ['Which package should I choose?', 'A landing page suits one campaign. A business website covers a broader service offering. Choose e-commerce when you need checkout and a gateway.'],
    ['What is included in a standard website?', 'Responsive design, one language, launch assistance and the pages and revisions shown in your package. Hosting and paid third-party tools are quoted separately.'],
    ['How are payments structured?', 'A 50% deposit starts standard development. The balance is due before launch. Larger custom projects may use milestones.'],
    ['Can you guarantee Google rankings?', 'SEO services cover research, implementation and monitoring. Rankings and traffic depend on factors outside the project scope.']
  ]).map(([q,a])=>'<details class="faq"><summary>'+q+'</summary><p>'+a+'</p></details>').join('');
  const workflow = '<ol class="workflow">'+['Choose a service','Discuss requirements','Confirm your quote','Pay the deposit','Design and development','Review and revisions','Final payment','Launch','Ongoing growth'].map(v=>'<li>'+v+'</li>').join('')+'</ol>';
  const motionCanvas = offset => '<canvas data-motion-canvas="'+offset+'" aria-hidden="true"></canvas>';
  const banner = '<section class="wrap section"><div class="banner motion-band">'+motionCanvas(.65)+'<div><p class="eyebrow">KITAFOLD</p><h2>'+t.enquire+'</h2></div>'+link('quote',t.quote+' ↗','class="button primary"')+'</div></section>';
  const intro = (title,desc='') => '<section class="motion-intro">'+motionCanvas(.05)+'<div class="wrap page-intro"><p class="eyebrow">KITAFOLD / '+t.serviceLabel+'</p><h1>'+title+'</h1>'+(desc?'<p>'+desc+'</p>':'')+'</div></section>';
  const comparison = '<div class="table-wrap"><table><thead><tr><th scope="col">'+t.packages+'</th><th scope="col">USD</th><th scope="col">'+t.pages+'</th><th scope="col">'+t.languages+'</th><th scope="col">'+t.revisions+'</th></tr></thead><tbody>'+catalog.packages.map(p=>'<tr><th scope="row">'+p.name+'</th><td>'+price(p.id)+'</td><td>'+p.pages+'</td><td>1</td><td>'+p.revisions+'</td></tr>').join('')+'</tbody></table></div>';
  const addons = [...new Set(catalog.addons.map(a=>a.group))].map(group=>'<details class="faq"><summary>'+group+'</summary><ul class="cost-list">'+catalog.addons.filter(a=>a.group===group).map(a=>'<li><span>'+a.name+(a.unit?' / '+a.unit:'')+'</span>'+price(a.id,a.kind)+'</li>').join('')+'</ul></details>').join('');
  const quoteForm = '<div class="wrap quote-layout"><form id="quotation"><fieldset><legend>'+t.packages+'</legend><label>'+t.select+'<select name="package"><option value="">'+t.none+'</option>'+catalog.packages.map(p=>'<option value="'+p.id+'">'+name(p)+'</option>').join('')+'</select></label><div class="inputs"><label>'+t.addPages+'<input type="number" min="0" max="100" name="pages" value="0"></label><label>'+t.languages+'<input type="number" min="1" max="6" name="languages" value="1"></label><label>'+t.products+'<input type="number" min="0" max="1000" name="products" value="0"></label></div></fieldset><fieldset><legend>'+t.addons+'</legend>'+[...new Set(catalog.addons.map(a=>a.group))].map(group=>'<details><summary>'+group+'</summary><div class="checks">'+catalog.addons.filter(a=>a.group===group&&!/^additional-(standard-page|language|\d+-products)$/.test(a.id)).map(a=>'<label><input type="checkbox" name="addon" value="'+a.id+'"><span>'+a.name+'</span></label>').join('')+'</div></details>').join('')+'</fieldset><fieldset><legend>'+t.monthly+'</legend>'+[['seo','SEO','seo'],['maintenance','Maintenance','maintenance']].map(([field,group,key])=>'<label>'+t[key]+'<select name="'+field+'"><option value="">'+t.none+'</option>'+catalog.services.filter(a=>a.group===group).map(a=>'<option value="'+a.id+'">'+a.name+'</option>').join('')+'</select></label>').join('')+'</fieldset></form><details class="quote-summary" id="quote-panel" open><summary>'+icon('calculator')+t.review+' <span id="quote-glance"></span></summary><div id="summary" aria-live="polite"></div><div class="quote-buttons"><button type="button" data-action="copy">'+icon('copy')+t.copy+'</button><button type="button" data-action="print">'+icon('print')+t.print+'</button><button type="button" data-action="reset">'+icon('reset')+t.reset+'</button></div><p id="quote-feedback" role="status"></p>'+link('contact',t.enquire+' ↗','class="button primary" id="request-final"')+'</details></div>';
  const contactForm = '<div class="wrap quote-layout"><form id="enquiry"><fieldset><legend>'+t.enquire+'</legend>'+[[t.name,'name','text',true],[formCopy[0],'business','text'],[t.email,'email','email',true],[formCopy[1],'phone','tel'],[t.country,'country','text'],[t.languages,'language','text'],[formCopy[2],'industry','text'],[t.website,'website','text'],[t.addons,'features','text'],[formCopy[3],'budget','text'],[formCopy[4],'date','date'],[formCopy[5],'url','url']].map(([label,name,type,req])=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+(req?'required':'')+' maxlength="200"></label>').join('')+'<label>'+t.description+'<textarea name="description" required maxlength="3000"></textarea></label><label class="check"><input type="checkbox" required> '+link('privacy',formCopy[6])+'</label><button class="button primary" type="submit">'+(email?t.enquire:formCopy[7])+'</button><p role="status" id="contact-feedback"></p></fieldset></form><aside class="plan">'+icon('mail')+'<h2>'+t.contact+'</h2>'+(email?'<a href="mailto:'+escape(email)+'">'+escape(email)+'</a>':'<p>'+formCopy[8]+'</p>')+(whatsapp?'<a href="https://wa.me/'+whatsapp+'">WhatsApp ↗</a>':'')+'</aside></div>';
  const featured = [catalog.packages[0],catalog.packages[3],catalog.packages[6]];
  const hero = '<div class="motion-story"><section class="hero"><div class="hero-inner wrap"><div class="hero-copy"><p class="eyebrow"><i></i>'+t.eyebrow+'</p><h1>'+heroLines[lang][0]+'<br>'+heroLines[lang][1]+'<br><em>'+heroLines[lang][2]+'</em></h1><p class="hero-intro">'+t.intro+'</p><div class="actions">'+link('services',t.explore+' <span>↗</span>','class="button primary"')+link('quote',t.quote+' <span>↗</span>','class="button ghost"')+'</div><div class="hero-price">'+(money(min)?t.starting+' <b>'+money(min)+'</b>':t.pricePending)+'</div></div><figure class="motion-figure">'+motionCanvas(0)+'<img src="/pavilion.webp"  width="1350" height="1013" alt="'+imageAlt[lang]+'"  fetchpriority="high"><figcaption><span class="dot">✦</span> KITAFOLD STUDIO</figcaption></figure></div></section></div>';
  const homepage = hero+'<div class="trust"><div class="wrap">'+(lang==='en'?['Transparent pricing','Mobile-first design','Multilingual solutions','Flexible scope','International support']:[t.services,t.website,t.languages,t.addons,t.contact]).map(v=>'<span><b>✦</b> '+v+'</span>').join('')+'</div></div><section class="wrap section"><p class="eyebrow">'+t.serviceLabel+'</p><div class="section-head"><div><h2>'+t.serviceTitle+'</h2><p>'+t.serviceIntro+'</p></div>'+link('services',t.explore+' ↗','class="text-link"')+'</div>'+serviceGrid+'</section>'+section(t.packages,cards(featured)+link('services#packages',t.all+' ↗','class="text-link"'))+banner;
  const packagePage = (title,ids) => intro(title,t.serviceIntro)+section(t.packages,cards(catalog.packages.filter(p=>ids.includes(p.id))))+banner;
  const pages = {
    '':homepage,
    services:'<section class="pricing-hero motion-intro">'+motionCanvas(.24)+'<div class="wrap pricing-hero-grid"><div><p class="eyebrow">'+t.eyebrow+'</p><h1>'+t.services+'</h1><p>'+t.serviceIntro+'</p><div class="actions">'+link('services#packages',t.packages+' ↓','class="button primary"')+link('quote',t.quote+' ↗','class="button ghost"')+'</div></div><div class="pricing-jump">'+[['comparison',t.comparison],['addons',t.addons],['monthly',t.monthly]].map(([id,label])=>link('services#'+id,label+' <span>↓</span>')).join('')+'</div></div></section>'+section(t.packages,cards(featured),'packages')+section(t.serviceTitle,serviceGrid)+section(t.all,cards(catalog.packages.filter(p=>!featured.includes(p))))+section(t.comparison,comparison,'comparison')+section(t.commerce,cards([catalog.packages[6]]))+section(t.addons,addons,'addons')+section(t.seo,services('SEO'))+section(t.maintenance,services('Maintenance'),'monthly')+section(t.branding,'<p>Logo design, identity, banners and social graphics for consistent digital campaigns.</p>','branding')+section(t.software,services('SaaS & Automation'))+section('SaaS subscriptions',subscriptions)+section(t.workflow,workflow)+section(t.faq,faq)+banner,
    quote:intro(t.quote,t.localDisclaimer)+quoteForm,
    contact:intro(t.contact)+contactForm,
    about:intro(t.about,t.intro)+section(t.workflow,workflow)+banner,
    'website-design':packagePage(t.website,catalog.packages.map(p=>p.id)),
    'e-commerce':packagePage(t.commerce,['p6','p7']),
    'landing-page':packagePage(headTitle['landing-page'],['p1']),
    'business-website':packagePage(headTitle['business-website'],['p4','p5']),
    'booking-website':packagePage(headTitle['booking-website'],['p9','p14','p15']),
    seo:intro(t.seo)+section(t.seo,services('SEO')+'<p>Keyword targets define the scope of research, optimisation and monitoring. Search rankings and traffic vary.</p>')+banner,
    maintenance:intro(t.maintenance)+section(t.maintenance,services('Maintenance')+'<p>Minor updates are limited to 15 minutes. New development, major redesigns and subscriptions are quoted separately.</p>')+banner,
    saas:intro(t.software)+section(t.software,services('SaaS & Automation'))+section('SaaS subscriptions',subscriptions)+banner,
    ai:intro(t.software)+section(t.software,'<p>Map repetitive workflows, identify useful automation and scope an MVP with appropriate human review.</p>')+banner,
    portfolio:intro(t.work)+section(t.work,'<p>Explore project scopes our team can deliver.</p>'+cards(featured))+banner,
    'case-studies':intro('Case studies')+section(t.work,'<p>Client case studies will appear here once publication permission and project outcomes are available.</p>')+banner,
    insights:intro(t.insights)+section('Choosing the right website scope','<p>Start with the customer action you want to support: an enquiry, an appointment or a checkout. List the content and integrations needed for that task, then select a package with enough pages and room to grow.</p>'+link('services',t.comparison+' ↗')),
    faq:intro(t.faq)+section(t.faq,faq),
    privacy:intro(t.privacy)+section(t.privacy,'<p>Quote selections are stored in your browser to preserve your choices. The enquiry form prepares a local draft. Information you choose to send by email is handled by the selected email service. Avoid including sensitive payment information in your enquiry.</p>'),
    terms:intro(t.terms)+section(t.terms,'<p>'+t.localDisclaimer+'</p><p>Standard projects require 50% before development and the remainder before launch. Milestone terms may apply to custom work. Hosting and server fees, domain registration and renewals, themes, plugins, subscriptions, payment processing and ongoing AI usage are excluded unless stated in a final quote. Customers supply content unless purchased separately. Scope changes and additional revisions require approval. Monthly services are billed separately.</p>')
  };
  for (const [path,key] of Object.entries(paths)) {
    const title = path ? (lang === 'en' ? headTitle[path] ?? t[key] : t[key])+' | KitaFold' : 'KitaFold — '+t.headline+' '+t.accent;
    const description = path ? (headTitle[path] && lang === 'en' ? headTitle[path] : t[key]) + ' · ' + t.intro : t.intro;
    const canonical = indexable ? '<link rel="canonical" href="'+origin+url(lang,path)+'">'+Object.keys(copy).map(l=>'<link rel="alternate" hreflang="'+locale(l)+'" href="'+origin+url(l,path)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+origin+url('en',path)+'">' : '';
    const languageMenu = '<details id="language-picker" class="language-picker"><summary aria-label="'+t.languages+'">'+flag(lang)+'<span>'+languages[lang]+'</span>'+icon('chevron')+'</summary><ul>'+Object.entries(languages).map(([l,label])=>'<li><a href="'+url(l,path)+'" hreflang="'+locale(l)+'" lang="'+locale(l)+'" data-language="'+l+'"'+(l===lang?' aria-current="true"':'')+'>'+flag(l)+'<span>'+label+'</span>'+(l===lang?icon('check'):'')+'</a></li>').join('')+'</ul></details>';
    const nav = '<header><div class="wrap nav"><a class="logo" href="'+url(lang)+'" aria-label="KitaFold">'+logo+'</a><nav aria-label="'+t.services+'">'+link('services',icon('layout')+t.services)+link('portfolio',icon('briefcase')+t.work)+link('about',icon('info')+t.about)+link('contact',icon('mail')+t.contact)+'</nav><div class="nav-controls">'+languageMenu+link('quote',icon('calculator')+t.quote,'class="button nav-cta"')+'</div></div></header>';
    const foot = '<footer><div class="wrap"><div class="foot-top"><a class="logo" href="'+url(lang)+'">'+logo+'</a><label>'+icon('coin')+t.currency+' <select id="currency"><option value="auto">↻ '+({en:'Automatic',zh:'自动',ms:'Automatik',th:'อัตโนมัติ',vi:'Tự động',km:'ស្វ័យប្រវត្តិ'}[lang])+'</option>'+[...new Set(['USD',...Object.values(countryCurrency)])].map(c=>'<option value="'+c+'">'+c+' · '+new Intl.DisplayNames([locale(lang)],{type:'currency'}).of(c)+'</option>').join('')+'</select></label></div><p>'+t.localDisclaimer+'</p><div class="foot-links">'+['services','portfolio','insights','faq','privacy','terms','contact'].map(r=>link(r,t[paths[r]])).join('')+'</div>'+(gtm?'<button id="analytics-consent" type="button" class="consent"></button>':'')+'<small>© '+new Date().getFullYear()+' KitaFold</small></div></footer>';
    const organization = {'@type':'Organization','@id':origin+'/#organization',name:'KitaFold',url:origin,description:t.intro};
    const graph = [organization];
    if (path) graph.push({'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'KitaFold',item:origin+url(lang)},
      {'@type':'ListItem',position:2,name:t[key],item:origin+url(lang,path)}
    ]});
    if (['website-design','e-commerce','landing-page','business-website','booking-website','seo','maintenance','saas','ai'].includes(path)) {
      graph.push({'@type':'Service',name:title.replace(' | KitaFold',''),description,provider:{'@id':organization['@id']},url:origin+url(lang,path)});
    }
    const schema = indexable ? '<script type="application/ld+json">'+escapeScript({'@context':'https://schema.org','@graph':graph})+'</script>' : '';
    const state = escapeScript({lang,t,formCopy});
    const html = '<!doctype html><html lang="'+locale(lang)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><meta name="description" content="'+escape(description)+'"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'"><meta property="og:type" content="website">'+(indexable?'<meta property="og:image" content="'+origin+'/pavilion.webp">':'')+'<meta name="robots" content="'+(indexable&&!['quote','case-studies'].includes(path)?'index,follow':'noindex,follow')+'">'+canonical+schema+(verification?'<meta name="google-site-verification" content="'+verification+'">':'')+'<link rel="stylesheet" href="/style.css"></head><body>'+nav+(demo?'<div class="demo">'+t.preview+'</div>':'')+'<main>'+pages[path]+'</main>'+foot+'<script id="site-state" type="application/json">'+state+'</script><script src="/app.mjs" type="module"></script><script src="/motion.mjs" type="module"></script></body></html>';
    const dir = 'dist'+url(lang,path);
    await mkdir(dir,{recursive:true});
    await writeFile(dir+'index.html',html.replaceAll('↗',arrow));
    if (indexable && !['quote','case-studies'].includes(path)) indexEntries.push({lang,path});
  }
}
await writeFile('dist/index.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>KitaFold</title><meta http-equiv="refresh" content="0; url=./en/">'+(indexable ? '<link rel="canonical" href="'+origin+'/en/">' : '<meta name="robots" content="noindex,follow">')+'</head><body><a href="./en/">Continue to KitaFold</a></body></html>');
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+indexEntries.map(({lang,path})=>'<url><loc>'+escape(origin+url(lang,path))+'</loc>'+[...Object.keys(copy),'x-default'].map(l=>'<xhtml:link rel="alternate" hreflang="'+locale(l)+'" href="'+escape(origin+url(l==='x-default'?'en':l,path))+'"/>').join('')+'</url>').join('')+'</urlset>');
await writeFile('dist/robots.txt',indexable?'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n');
console.log('Built '+Object.keys(paths).length * Object.keys(copy).length+' localized routes ('+(demo?'simulation':'production configuration')+')');
