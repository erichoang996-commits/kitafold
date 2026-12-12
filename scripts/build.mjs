import { loadProjects, localized } from './portfolio.mjs';
import { policyContent } from '../src/policies.mjs';
import { icon } from '../src/icons.mjs';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { copy, languages, locale, packageNames, translatedFaq, contactCopy, imageAlt } from '../src/i18n.mjs';
import { countryCurrency } from '../src/model.mjs';

const read = async path => JSON.parse(await readFile(path,'utf8'));
const demo = process.argv.includes('--demo');
const catalog = await read('config/catalog.json');
const approved = await read('config/prices.json');
const siteAddress = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
const origin = siteAddress?.origin ?? '';
const basePath = siteAddress?.pathname.replace(/\/+$/, '') ?? '';
const sitePath = path => basePath + path;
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
const paths = {
  '':'headline',services:'services',about:'about','website-design':'website',
  'e-commerce':'commerce','landing-page':'website','business-website':'website',
  'booking-website':'website',seo:'seo',maintenance:'maintenance',saas:'software',ai:'software',
  portfolio:'work','case-studies':'work',insights:'insights',faq:'faq',contact:'contact',
  quote:'quote',privacy:'privacy',terms:'terms',cookies:'cookies',refunds:'refunds',delivery:'delivery'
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
const logo = '<svg viewBox="0 0 32 32" width="36" height="36" aria-hidden="true"><path fill="currentColor" d="M2 25V8l9-5v17zM12 19l9-5 9 5-9 10zM12 17V3l16 9z"/></svg><span>KitaFold<span class="dot">.</span></span>';
const routePath = (lang,path='') => '/' + lang + '/' + (path ? path.includes('#') ? path.replace('#','/#') : path + '/' : '');
const url = (lang,path) => sitePath(routePath(lang,path));
const flagCodes = {en:'gb',zh:'cn',ms:'my',th:'th',vi:'vn',km:'kh'};
const flag = language => '<img class="flag" src="'+sitePath('/flags/'+flagCodes[language]+'.svg')+'" alt="" width="22" height="16">';
const headTitle = { 'website-design':'Website Design', 'landing-page':'Landing Page Design','business-website':'Business Website Design','booking-website':'Booking Website Development','ai':'AI & Automation','saas':'SaaS Development','case-studies':'Case Studies' };

await mkdir('dist',{recursive:true});
await mkdir('dist/flags',{recursive:true});
for (const code of Object.values(flagCodes)) await copyFile('src/flags/'+code+'.svg','dist/flags/'+code+'.svg');
await copyFile('src/flags/LICENSE','dist/flags/LICENSE');
for (const file of ['style.css','app.mjs','model.mjs','icons.mjs','motion.mjs','pavilion.webp','studio.webp']) await copyFile('src/' + file,'dist/' + file);
await writeFile('dist/data.mjs','export default ' + JSON.stringify({catalog,prices,rates,version,demo,contact:{email,whatsapp},countryCurrency,packageNames,gtm}) + ';\n');
const projects = await loadProjects();
const indexEntries = [];
const escapeScript = data => JSON.stringify(data).replaceAll('<','\\u003c');
for (const [lang,t] of Object.entries(copy)) {
  const formCopy = contactCopy[lang];
  const name = item => packageNames[lang]?.[Number(item.id.slice(1)) - 1] ?? item.name;
  const link = (path,label,attrs='') => '<a href="' + url(lang,path) + '" ' + attrs + '>' + label + '</a>';
  const price = (id,kind) => '<strong class="price" data-cents="' + (prices[id] ?? '') + '">' + (money(prices[id]) ? (kind === 'starting' ? t.starting.replace(/Websites from/,'From') + ' ' : '') + money(prices[id]) + (kind === 'monthly' ? ' / mo' : '') : t.custom) + '</strong><small class="estimate"></small>';
  const sales = {
    en:{
      estimate:'Estimate my website',
      seePackages:'Find my package',
      choose:'Price this package',
      seoTitle:'Build pages worth finding',
      seoBody:'Start with the services you want to sell and the questions customers search for. We turn those into a page plan, clear titles and stronger internal links, with a defined scope before work starts.',
      fit:{p1:'One page for a campaign, launch or a focused offer.',p4:'A structured site for businesses that need more qualified enquiries.',p7:'A storefront that helps customers browse, choose and check out.'}
    },
    zh:{
      estimate:'先算我的建站预算',
      seePackages:'找到适合我的套餐',
      choose:'计算此套餐预算',
      seoTitle:'让想买的人找到你的服务',
      seoBody:'从你最想推广的服务和客户常搜的问题出发，规划每个页面的主题、标题和内部链接，让客户找到需要的信息后知道下一步怎么联系你。',
      fit:{p1:'有一个活动或主打服务？用一页聚焦一个转化目标。',p4:'想把服务讲清楚并接到询盘？从完整的企业网站开始。',p7:'需要在线销售？让顾客从浏览商品到下单少走几步。'}
    },
    ms:{estimate:'Kira bajet laman saya',seePackages:'Cari pakej yang sesuai',choose:'Kira harga pakej'},
    th:{estimate:'ประเมินงบเว็บไซต์ของฉัน',seePackages:'หาแพ็กเกจที่เหมาะกับฉัน',choose:'คำนวณราคาแพ็กเกจ'},
    vi:{estimate:'Tính ngân sách website',seePackages:'Tìm gói phù hợp',choose:'Tính chi phí gói này'},
    km:{estimate:'ប៉ាន់ស្មានថវិកាគេហទំព័រ',seePackages:'រកកញ្ចប់សមរម្យ',choose:'គណនាតម្លៃកញ្ចប់'}
  }[lang];
  const card = (p,i) => '<article class="plan" data-package="' + p.id + '"><span class="plan-icon">' + icon(['layout','brand','spark','layout','shield','bag','bag'][i % 7]) + '</span><h3>' + name(p) + '</h3>' + (sales.fit?.[p.id] ? '<p class="plan-fit">'+escape(sales.fit[p.id])+'</p>' : '') + price(p.id) + '<div class="plan-meta">' + p.pages + ' ' + t.pages + ' <span>·</span> 1 ' + t.languages + ' <span>·</span> ' + p.revisions + ' ' + t.revisions + '</div><ul>' + p.features.slice(0,3).map(v=>'<li>'+icon('check')+v+'</li>').join('') + '</ul><details><summary>' + t.details + '</summary><ul>' + p.features.slice(3).map(v=>'<li>'+v+'</li>').join('') + '</ul><p>' + (p.exclusions ?? '') + '</p></details>' + link('quote',sales.choose + ' <span>↗</span>','class="plan-button" data-select="' + p.id + '"') + '</article>';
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
  const actionCopy = {
    en:['Have a project in mind?','Get an estimated price in minutes. Share your brief for a confirmed scope and quote before you commit.','Pick a package. See what it will cost.','Compare what is included, then choose a package to open your estimate. Adjust pages, languages or extras as needed.','Share your requirements and preferred timeline. Your written proposal will confirm the work, cost and next steps.','Start with three steps','Choose a package','Build your estimate','Send your brief','See our work'],
    zh:['想把你的项目做出来？','几分钟内先看预算。把需求发给我们，确认范围和书面报价后再决定。','选好套餐，马上看预算。','先比较每个套餐包含的内容，选中后就能生成预算。页面、语言和附加功能都可以调整。','告诉我们你想做什么、希望何时上线。我们会在书面报价中确认服务范围、费用和下一步。','三步启动你的项目','选择套餐','生成预算','发送项目需求','查看作品集'],
    ms:['Ada projek dalam fikiran?','Dapatkan anggaran bajet dan kongsi keperluan anda untuk sebut harga.','Pilih pakej dan semak kos','Bandingkan pakej dan ubah anggaran mengikut keperluan anda.','Kongsi keperluan dan jadual projek anda.','Tiga langkah untuk bermula','Pilih pakej','Bina anggaran','Hantar ringkasan','Lihat hasil kerja'],
    th:['กำลังวางแผนโปรเจกต์อยู่หรือไม่','ดูงบประมาณเบื้องต้น แล้วส่งรายละเอียดเพื่อยืนยันขอบเขตและราคา','เลือกแพ็กเกจและดูงบประมาณ','เปรียบเทียบสิ่งที่รวมในแต่ละแพ็กเกจและปรับตามความต้องการ','ส่งรายละเอียดงานและกำหนดเวลาที่คุณต้องการ','เริ่มต้นในสามขั้นตอน','เลือกแพ็กเกจ','สร้างประมาณการ','ส่งรายละเอียด','ดูผลงาน'],
    vi:['Bạn đang có dự án?','Xem dự toán và gửi yêu cầu để xác nhận phạm vi và báo giá.','Chọn gói và xem chi phí','So sánh các gói và tuỳ chỉnh dự toán theo nhu cầu.','Chia sẻ yêu cầu và thời gian triển khai dự kiến.','Bắt đầu với ba bước','Chọn gói','Tạo dự toán','Gửi yêu cầu','Xem dự án'],
    km:['មានគម្រោងក្នុងចិត្តមែនទេ?','ពិនិត្យថវិកាប៉ាន់ស្មាន ហើយផ្ញើតម្រូវការដើម្បីបញ្ជាក់តម្លៃ។','ជ្រើសកញ្ចប់ និងពិនិត្យតម្លៃ','ប្រៀបធៀបកញ្ចប់ និងកែប្រែតាមតម្រូវការ។','ចែករំលែកតម្រូវការ និងពេលវេលាគម្រោង។','ចាប់ផ្ដើមបីជំហាន','ជ្រើសកញ្ចប់','បង្កើតការប៉ាន់ស្មាន','ផ្ញើតម្រូវការ','មើលគម្រោង']
  }[lang];
  const policyTitle = key => (policyContent[key][lang] ?? policyContent[key].en)[0];
  const orderSteps = section(actionCopy[5],'<ol class="order-steps">'+[
    ['services#packages',actionCopy[6]],['quote',actionCopy[7]],['contact',actionCopy[8]]
  ].map(([path,text],index)=>'<li>'+link(path,'<span>0'+(index+1)+'</span>'+escape(text)+arrow)+'</li>').join('')+'</ol>');
  const journeyCopy = {
    en:[
      ['Build a website around your goals','Choose a site structure that makes your services easy to understand on desktop and mobile.'],
      ['Make every page easier to discover','Plan page titles, internal links and content around the questions your customers search for.'],
      ['Get a quote you can act on','Set your page count, languages and features to estimate the scope before sharing your brief.']
    ],
    zh:[
      ['先搭好网站结构','按客户的浏览路径规划首页、服务页和联系页，让桌面和手机用户都能快速找到重点。'],
      ['让客户在搜索中找到你','围绕客户会搜索的问题规划页面标题、内容与内部链接，再把流量引向合适的服务页。'],
      ['把需求变成可确认的报价','调整页数、语言和功能，先看预算，再提交需求确认范围和书面报价。']
    ]
  }[lang] ?? [[t.website,t.serviceIntro],[t.seo,t.serviceIntro],[t.quote,actionCopy[4]]];
  const journeyLinks = [['website-design',t.website,'layout'],['seo',t.seo,'search'],['quote',t.quote,'calculator']];
  const journeyScreens = [
    '<div class="journey-browser"><div class="mock-top"><b>KitaFold</b><span>'+t.services+'</span><span>'+t.contact+'</span></div><div class="mock-site"><div><strong>'+t.website+'</strong><span>'+t.explore+'</span></div><img src="'+sitePath('/studio.webp')+'" alt="" loading="lazy" width="1200" height="800"></div><div class="mock-tiles"><span>'+t.website+'</span><span>'+t.seo+'</span><span>'+t.maintenance+'</span></div></div>',
    '<div class="journey-browser mock-search"><div class="mock-top">'+icon('search')+'<span>'+t.website+' · '+t.seo+'</span></div><div class="mock-result"><small>'+escape(siteAddress ? siteAddress.host+basePath : 'KitaFold')+' › '+t.services+'</small><strong>'+t.website+' | KitaFold</strong><p>'+t.intro+'</p></div><div class="mock-tags"><span>Title tag</span><span>Meta description</span><span>Internal links</span></div></div>',
    '<div class="journey-browser mock-quote"><div class="mock-top">'+icon('calculator')+'<span>'+t.quote+'</span></div><div class="mock-tiles"><span>'+t.pages+'</span><span>'+t.languages+'</span><span>'+t.addons+'</span></div><div class="mock-result"><small>'+t.review+'</small><strong>'+t.pricePending+'</strong><p>'+t.localDisclaimer+'</p></div></div>'
  ];
  const journey = '<section class="wrap section journey"><h2>'+actionCopy[5]+'</h2><div class="journey-grid" data-journey-active="0"><div class="journey-stage" aria-hidden="true">'+journeyScreens.map((screen,index)=>'<div class="journey-screen" data-journey-screen="'+index+'">'+screen+'</div>').join('')+'</div><ol class="journey-steps">'+journeyCopy.map(([title,description],index)=>{
    const [route,label,mark] = journeyLinks[index];
    return '<li data-journey-step="'+index+'"><article><span class="plan-icon">'+icon(mark)+'</span><h3>'+escape(title)+'</h3><p>'+escape(description)+'</p>'+link(route,label+' '+arrow,'class="text-link"')+'</article></li>';
  }).join('')+'</ol></div></section>';
  const projectTitle = lang === 'zh' ? '作品集' : t.work;
  const filterAll = {en:'All projects',zh:'全部作品',ms:'Semua projek',th:'ทุกโครงการ',vi:'Tất cả dự án',km:'គម្រោងទាំងអស់'}[lang];
  const interfaceCopy = {
    en:['Menu','Preview image','Close preview'],zh:['菜单','预览作品','关闭预览'],
    ms:['Menu','Pratonton imej','Tutup pratonton'],th:['เมนู','ดูภาพตัวอย่าง','ปิดภาพตัวอย่าง'],
    vi:['Menu','Xem trước hình ảnh','Đóng bản xem trước'],km:['ម៉ឺនុយ','មើលរូបភាពជាមុន','បិទការមើលជាមុន']
  }[lang];
  const projectFilters = [...new Set(projects.map(project=>project.category))];
  const projectCards = '<div class="portfolio-ui"><div class="project-filters" hidden aria-label="'+escape(projectTitle)+'">'+['all',...projectFilters].map(category=>'<button type="button" data-project-filter="'+category+'" aria-pressed="'+(category==='all')+'">'+escape(category==='all'?filterAll:t[category])+'</button>').join('')+'</div><div class="project-grid">'+projects.map(project=>{
    const title = escape(localized(project.title,lang));
    const cover = project.cover ? '<a class="project-media" href="'+sitePath('/projects/'+escape(project.cover))+'" data-project-preview><img src="'+sitePath('/projects/'+escape(project.cover))+'" alt="'+escape(localized(project.coverAlt,lang))+'" loading="lazy" width="1280" height="800"><span class="project-preview-action">'+icon('search')+interfaceCopy[1]+'</span></a>' : '';
    const projectUrl = project.url === '/en/' ? url(lang) : project.url?.startsWith('/') ? sitePath(project.url) : project.url;
    return '<article class="project-card" data-project-category="'+project.category+'"><div class="project-cover">'+cover+'</div><div class="project-content"><p class="eyebrow">'+escape(t[project.category])+(project.year?' · '+project.year:'')+'</p><h3>'+title+'</h3><p>'+escape(localized(project.description,lang))+'</p>'+(project.stack?.length?'<ul class="project-tags">'+project.stack.map(tag=>'<li>'+escape(tag)+'</li>').join('')+'</ul>':'')+(projectUrl?'<a class="project-link" href="'+escape(projectUrl)+'">'+t.details+arrow+'</a>':'')+'</div></article>';
  }).join('')+'</div></div>';
  const projectPreview = '<dialog class="project-preview" id="project-preview" aria-labelledby="project-preview-title">'+
    '<div class="project-preview-bar"><h2 id="project-preview-title"></h2><form method="dialog"><button type="submit">'+icon('close')+interfaceCopy[2]+'</button></form></div>'+
    '<figure></figure></dialog>';
  const policyPages = Object.fromEntries(Object.entries(policyContent).map(([key,translations])=>{
    const [title,lead,items] = translations[lang] ?? translations.en;
    return [key, introPolicy(title,lead,items,translations[lang] ? locale(lang) : 'en')];
  }));
  function introPolicy(title,lead,items,policyLang){
    return '<article class="policy-page" lang="'+policyLang+'">'+intro(escape(title),escape(lead))+'<div class="wrap policy-body">'+items.map(([heading,body])=>'<section><h2>'+escape(heading)+'</h2><p>'+escape(body)+'</p></section>').join('')+link('contact',t.contact+' '+arrow,'class="button primary"')+'</div></article>';
  }
  const banner = '<section class="wrap section"><div class="banner"><div><h2>'+actionCopy[0]+'</h2><p>'+actionCopy[1]+'</p></div>'+link('quote',sales.estimate+' ↗','class="button primary"')+'</div></section>';
  function intro(title,desc='') { return '<section class="page-heading"><div class="wrap page-intro"><h1>'+title+'</h1>'+(desc?'<p>'+desc+'</p>':'')+'</div></section>'; }
  const comparison = '<div class="table-wrap"><table><thead><tr><th scope="col">'+t.packages+'</th><th scope="col">USD</th><th scope="col">'+t.pages+'</th><th scope="col">'+t.languages+'</th><th scope="col">'+t.revisions+'</th></tr></thead><tbody>'+catalog.packages.map(p=>'<tr><th scope="row">'+p.name+'</th><td>'+price(p.id)+'</td><td>'+p.pages+'</td><td>1</td><td>'+p.revisions+'</td></tr>').join('')+'</tbody></table></div>';
  const addons = [...new Set(catalog.addons.map(a=>a.group))].map(group=>'<details class="faq"><summary>'+group+'</summary><ul class="cost-list">'+catalog.addons.filter(a=>a.group===group).map(a=>'<li><span>'+a.name+(a.unit?' / '+a.unit:'')+'</span>'+price(a.id,a.kind)+'</li>').join('')+'</ul></details>').join('');
  const quoteForm = '<div class="wrap quote-layout"><form id="quotation"><fieldset><legend>'+t.packages+'</legend><label>'+t.select+'<select name="package"><option value="">'+t.none+'</option>'+catalog.packages.map(p=>'<option value="'+p.id+'">'+name(p)+'</option>').join('')+'</select></label><div class="inputs"><label>'+t.addPages+'<input type="number" min="0" max="100" name="pages" value="0"></label><label>'+t.languages+'<input type="number" min="1" max="6" name="languages" value="1"></label><label>'+t.products+'<input type="number" min="0" max="1000" name="products" value="0"></label></div></fieldset><fieldset><legend>'+t.addons+'</legend>'+[...new Set(catalog.addons.map(a=>a.group))].map(group=>'<details><summary>'+group+'</summary><div class="checks">'+catalog.addons.filter(a=>a.group===group&&!/^additional-(standard-page|language|\d+-products)$/.test(a.id)).map(a=>'<label><input type="checkbox" name="addon" value="'+a.id+'"><span>'+a.name+'</span></label>').join('')+'</div></details>').join('')+'</fieldset><fieldset><legend>'+t.monthly+'</legend>'+[['seo','SEO','seo'],['maintenance','Maintenance','maintenance']].map(([field,group,key])=>'<label>'+t[key]+'<select name="'+field+'"><option value="">'+t.none+'</option>'+catalog.services.filter(a=>a.group===group).map(a=>'<option value="'+a.id+'">'+a.name+'</option>').join('')+'</select></label>').join('')+'</fieldset></form><details class="quote-summary" id="quote-panel" open><summary>'+icon('calculator')+t.review+' <span id="quote-glance"></span></summary><div id="summary" aria-live="polite"></div><div class="quote-buttons"><button type="button" data-action="copy">'+icon('copy')+t.copy+'</button><button type="button" data-action="print">'+icon('print')+t.print+'</button><button type="button" data-action="reset">'+icon('reset')+t.reset+'</button></div><p id="quote-feedback" role="status"></p>'+link('contact',t.enquire+' ↗','class="button primary" id="request-final"')+'</details></div>';
  const contactForm = '<div class="wrap quote-layout"><form id="enquiry"><fieldset><legend>'+t.enquire+'</legend>'+[[t.name,'name','text',true],[formCopy[0],'business','text'],[t.email,'email','email',true],[formCopy[1],'phone','tel'],[t.country,'country','text'],[t.languages,'language','text'],[formCopy[2],'industry','text'],[t.website,'website','text'],[t.addons,'features','text'],[formCopy[3],'budget','text'],[formCopy[4],'date','date'],[formCopy[5],'url','url']].map(([label,name,type,req])=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+(req?'required':'')+' maxlength="200"></label>').join('')+'<label>'+t.description+'<textarea name="description" required maxlength="3000"></textarea></label><label class="check"><input type="checkbox" required> '+link('privacy',formCopy[6])+'</label><button class="button primary" type="submit">'+(email?t.enquire:formCopy[7])+'</button><p role="status" id="contact-feedback"></p></fieldset></form><aside class="plan">'+icon('mail')+'<h2>'+t.contact+'</h2>'+(email?'<a href="mailto:'+escape(email)+'">'+escape(email)+'</a>':'<p>'+formCopy[8]+'</p>')+(whatsapp?'<a href="https://wa.me/'+whatsapp+'">WhatsApp ↗</a>':'')+'</aside></div>';
  const featured = [catalog.packages[0],catalog.packages[3],catalog.packages[6]];
  const editorial = {
    en:['Websites built', 'to move business.', 'We design and develop websites, then make it easier for the right customers to find you.', 'Explore services','Selected work'],
    zh:['做一个好网站，', '让生意往前走。','从网站设计与开发，到 SEO 和询盘体验。让想买的人找得到你，也更容易联系你。','探索服务','精选作品'],
    ms:['Laman web untuk', 'mengembangkan perniagaan.',t.intro,t.explore,t.work],
    th:['เว็บไซต์เพื่อ', 'การเติบโตของธุรกิจ',t.intro,t.explore,t.work],
    vi:['Website giúp', 'doanh nghiệp tiến xa.',t.intro,t.explore,t.work],
    km:['គេហទំព័រសម្រាប់', 'កំណើនអាជីវកម្ម។',t.intro,t.explore,t.work]
  }[lang];
  const serviceDescriptions = {
    website:'把你的服务、差异和联系入口做成一个好用的网站。',
    commerce:'从商品页到结账，把购买路径梳理清楚。',
    seo:'用清晰的页面结构和内容，让目标客户更容易发现你。',
    software:'把重复的工作流程交给自动化和内部工具。',
    branding:'建立统一的视觉表达，让客户更容易记住你。',
    maintenance:'上线后继续更新内容、检查网站并处理改动。'
  };
  const serviceStack = '<div class="service-stack">'+category.map(([key,path,desc,mark],index)=>
    '<details name="home-services" class="service-panel" data-service-panel '+(index===0?'open':'')+'>'+
    '<summary>'+icon(mark)+'<h3>'+t[key]+'</h3>'+icon('chevron')+'</summary>'+
    '<div class="service-panel-body"><p>'+(lang==='zh'?serviceDescriptions[key]:lang==='en'?desc:t.serviceIntro)+'</p>'+
    link(path,t.details+' '+arrow,'class="button ghost"')+'</div></details>').join('')+'</div>';
  const hero = '<section class="editorial-hero wrap"><div class="hero-masthead"><h1>'+editorial[0]+'<br>'+editorial[1]+'</h1>'+
    '<div class="hero-aside"><p>'+editorial[2]+'</p><div class="actions">'+link('quote',sales.estimate+' '+arrow,'class="button primary"')+
    link('services#packages',sales.seePackages+' '+arrow,'class="text-link"')+'</div></div></div>'+
    '<div class="editorial-art" data-parallax><img src="'+sitePath('/studio.webp')+'" alt="" fetchpriority="high" width="1536" height="1024">'+
    '<div class="art-actions">'+link('services',editorial[3]+' '+arrow,'class="button pill-light"')+'<span>'+t.website+' · '+t.seo+'</span></div></div></section>';
  const selectedWork = '<section class="work-band"><div class="wrap section"><div class="section-head"><h2>'+editorial[4]+'</h2>'+
    link('portfolio',actionCopy[9]+' '+arrow,'class="text-link"')+'</div>'+projectCards+'</div></section>';
  const homepage = hero+'<section class="wrap section service-editorial"><div class="service-heading"><h2>'+t.serviceTitle+'</h2><p>'+t.serviceIntro+'</p></div>'+
    serviceStack+'</section>'+selectedWork+journey+
    section(t.packages,cards(featured)+link('services#packages',t.all+' '+arrow,'class="text-link"'),'packages')+banner;
  const guides = ({
    zh:[
      ['选对网站方案','如果你希望访客完成一个明确的动作，例如预约或询价，优先做一页聚焦的落地页。需要展示完整服务、案例和团队时，企业网站更合适。需要商品管理、结账和运费规则时，选择电商方案。','website-design'],
      ['SEO 从网站结构开始','为每项核心服务安排一个页面，使用访客听得懂的标题和描述，在相关内容间建立清楚的链接。新站上线后再用搜索数据验证用户实际使用的词和浏览路径。','seo'],
      ['准备一份能估价的建站需求','列出预计页数、语言、需保留或迁移的内容，以及预约、支付等功能。把必须上线的内容和可以后补的功能分开，预算和交付范围会更容易确认。','quote']
    ],
    en:[
      ['Choose the right website scope','Start with the action you want a visitor to take. A landing page is a good fit for one focused offer. Use a business website to explain multiple services and share work, and choose ecommerce for products, checkout and shipping.','website-design'],
      ['Plan SEO into your website','Give each core offer a page with a clear title and relevant description. Link related pages so visitors can move naturally from a question to a service. After launch, check which searches actually bring people to your site.','seo'],
      ['Prepare a brief you can price','List your pages, languages and content to migrate, then identify features such as booking or payments. Separate launch essentials from later additions to make your budget and schedule easier to agree on.','quote']
    ]
  })[lang] ?? [
    [t.website,t.serviceIntro,'website-design'],
    [t.seo,t.intro,'seo'],
    [t.quote,actionCopy[4],'quote']
  ];
  const insights = '<section class="wrap section" aria-label="'+t.insights+'"><div class="insight-grid">'+guides.map(([title,body,route],index)=>
    '<article class="insight-card"><div class="insight-art insight-art-'+index+'" aria-hidden="true">'+
    (index===0?'<img src="'+sitePath('/studio.webp')+'" alt="" loading="lazy" width="1536" height="1024">':icon(index===1?'search':'calculator'))+'</div>'+
    '<div class="insight-copy"><h2>'+escape(title)+'</h2><p>'+escape(body)+'</p>'+link(route,t.details+' '+arrow,'class="text-link"')+'</div></article>').join('')+'</div></section>';
  const packagePage = (title,ids) => intro(title,t.serviceIntro)+section(t.packages,cards(catalog.packages.filter(p=>ids.includes(p.id))))+banner;
  const pages = {
    '':homepage,
    services:'<section class="pricing-hero"><div class="wrap pricing-hero-grid"><div><h1>'+t.services+'</h1><p>'+t.serviceIntro+'</p><div class="actions">'+link('services#packages',t.packages+' ↓','class="button primary"')+link('quote',t.quote+' ↗','class="button ghost"')+'</div></div><div class="pricing-jump">'+[['comparison',t.comparison],['addons',t.addons],['monthly',t.monthly]].map(([id,label])=>link('services#'+id,label+' <span>↓</span>')).join('')+'</div></div></section>'+section(actionCopy[2],'<p class="section-lead">'+actionCopy[3]+'</p>'+cards(featured),'packages')+section(t.serviceTitle,serviceGrid)+section(t.all,cards(catalog.packages.filter(p=>!featured.includes(p))))+journey+section(t.comparison,comparison,'comparison')+section(t.commerce,cards([catalog.packages[6]]))+section(t.addons,addons,'addons')+section(t.seo,services('SEO'))+section(t.maintenance,services('Maintenance'),'monthly')+section(t.branding,'<p>Logo design, identity, banners and social graphics for consistent digital campaigns.</p>','branding')+section(t.software,services('SaaS & Automation'))+section('SaaS subscriptions',subscriptions)+section(t.workflow,workflow)+section(t.faq,faq)+banner,
    quote:intro(t.quote,actionCopy[3]+' '+t.localDisclaimer)+quoteForm,
    contact:intro(t.contact,actionCopy[4])+contactForm,
    about:intro(t.about,t.intro)+'<figure class="wrap about-art" data-parallax><img src="'+sitePath('/pavilion.webp')+'" alt="'+imageAlt[lang]+'" width="1350" height="1013" loading="lazy"></figure>'+section(t.workflow,workflow)+banner,
    'website-design':packagePage(t.website,catalog.packages.map(p=>p.id)),
    'e-commerce':packagePage(t.commerce,['p6','p7']),
    'landing-page':packagePage(headTitle['landing-page'],['p1']),
    'business-website':packagePage(headTitle['business-website'],['p4','p5']),
    'booking-website':packagePage(headTitle['booking-website'],['p9','p14','p15']),
    seo:intro(sales.seoTitle ?? t.seo,sales.seoBody ?? t.serviceIntro)+section(t.seo,services('SEO')+'<p>Keyword targets define the scope of research, optimisation and monitoring. Search rankings and traffic vary.</p>')+banner,
    maintenance:intro(t.maintenance)+section(t.maintenance,services('Maintenance')+'<p>Minor updates are limited to 15 minutes. New development, major redesigns and subscriptions are quoted separately.</p>')+banner,
    saas:intro(t.software)+section(t.software,services('SaaS & Automation'))+section('SaaS subscriptions',subscriptions)+banner,
    ai:intro(t.software)+section(t.software,'<p>Map repetitive workflows, identify useful automation and scope an MVP with appropriate human review.</p>')+banner,
    portfolio:intro(projectTitle)+'<section class="wrap section" aria-label="'+escape(projectTitle)+'">'+projectCards+'</section>'+orderSteps+banner,
    'case-studies':intro('Case studies')+section(projectTitle,projectCards)+banner,
    insights:intro(t.insights)+insights+banner,
    faq:intro(t.faq)+section(t.faq,faq),
    ...policyPages
  };
  for (const [path,key] of Object.entries(paths)) {
    const pageLabel = policyContent[path] ? policyTitle(path) : path==='portfolio' ? projectTitle : lang === 'en' ? headTitle[path] ?? t[key] : t[key];
    const title = path ? pageLabel+' | KitaFold' : 'KitaFold — '+t.website+' & '+t.seo;
    const description = policyContent[path] ? (policyContent[path][lang] ?? policyContent[path].en)[1] : path === 'seo' && sales.seoBody ? sales.seoBody : path ? pageLabel + ' · ' + t.intro : editorial[2];
    const canonical = indexable ? '<link rel="canonical" href="'+origin+url(lang,path)+'">'+Object.keys(copy).map(l=>'<link rel="alternate" hreflang="'+locale(l)+'" href="'+origin+url(l,path)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+origin+url('en',path)+'">' : '';
    const languageMenu = '<details id="language-picker" class="language-picker"><summary aria-label="'+t.languages+'">'+flag(lang)+'<span>'+languages[lang]+'</span>'+icon('chevron')+'</summary><ul>'+Object.entries(languages).map(([l,label])=>'<li><a href="'+url(l,path)+'" hreflang="'+locale(l)+'" lang="'+locale(l)+'" data-language="'+l+'"'+(l===lang?' aria-current="true"':'')+'>'+flag(l)+'<span>'+label+'</span>'+(l===lang?icon('check'):'')+'</a></li>').join('')+'</ul></details>';
    const navLinks = [['services', t.services, 'layout'],['portfolio',projectTitle,'briefcase'],['about',t.about,'info'],['insights',t.insights,'layout'],['contact',t.contact,'mail']];
    const serviceGroup = ['services','website-design','e-commerce','landing-page','business-website','booking-website','seo','maintenance','saas','ai'];
    const currentNav = serviceGroup.includes(path) ? 'services' : path === 'case-studies' ? 'portfolio' : path;
    const nav = '<header class="site-header"><div class="wrap nav"><a class="logo" href="'+url(lang)+'" aria-label="KitaFold">'+logo+'</a>'+
      '<nav id="site-navigation" aria-label="'+interfaceCopy[0]+'">'+navLinks.map(([route,label,mark])=>link(route,icon(mark)+label,
        path===route?'aria-current="page"':currentNav===route?'class="nav-current"':'')).join('')+
      link('quote',icon('calculator')+t.quote,'class="mobile-quote-link"'+(path==='quote'?' aria-current="page"':''))+'</nav>'+
      '<div class="nav-controls">'+languageMenu+link('quote',icon('calculator')+t.quote,'class="button nav-cta"'+(path==='quote'?' aria-current="page"':''))+
      '<button class="site-menu" type="button" hidden aria-label="'+interfaceCopy[0]+'" aria-controls="site-navigation" aria-expanded="false">'+icon('menu')+'<span>'+interfaceCopy[0]+'</span></button></div></div>'+
      '<div class="reading-progress" aria-hidden="true"></div></header>';

    const foot = '<footer><div class="wrap"><div class="foot-top"><a class="logo" href="'+url(lang)+'">'+logo+'</a><label>'+icon('coin')+t.currency+' <select id="currency"><option value="auto">↻ '+({en:'Automatic',zh:'自动',ms:'Automatik',th:'อัตโนมัติ',vi:'Tự động',km:'ស្វ័យប្រវត្តិ'}[lang])+'</option>'+[...new Set(['USD',...Object.values(countryCurrency)])].map(c=>'<option value="'+c+'">'+c+' · '+new Intl.DisplayNames([locale(lang)],{type:'currency'}).of(c)+'</option>').join('')+'</select></label></div><p>'+t.localDisclaimer+'</p><div class="foot-links">'+['services','portfolio','insights','faq','terms','privacy','cookies','refunds','delivery','contact'].map(r=>link(r,policyContent[r]?policyTitle(r):r==='portfolio'?projectTitle:t[paths[r]])).join('')+'</div>'+(gtm?'<button id="analytics-consent" type="button" class="consent"></button>':'')+'<small>© '+new Date().getFullYear()+' KitaFold</small></div></footer>';
    const organization = {'@type':'Organization','@id':origin+sitePath('/#organization'),name:'KitaFold',url:origin+sitePath('/'),description:t.intro};
    const graph = [organization];
    if (path) graph.push({'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'KitaFold',item:origin+url(lang)},
      {'@type':'ListItem',position:2,name:pageLabel,item:origin+url(lang,path)}
    ]});
    if (['website-design','e-commerce','landing-page','business-website','booking-website','seo','maintenance','saas','ai'].includes(path)) {
      graph.push({'@type':'Service',name:title.replace(' | KitaFold',''),description,provider:{'@id':organization['@id']},url:origin+url(lang,path)});
    }
    const schema = indexable ? '<script type="application/ld+json">'+escapeScript({'@context':'https://schema.org','@graph':graph})+'</script>' : '';
    const state = escapeScript({lang,t,formCopy,page:path});
    const html = '<!doctype html><html lang="'+locale(lang)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><meta name="description" content="'+escape(description)+'"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'"><meta property="og:type" content="website">'+(indexable?'<meta property="og:image" content="'+origin+sitePath('/studio.webp')+'">':'')+'<meta name="robots" content="'+(indexable&&!['quote','case-studies'].includes(path)?'index,follow':'noindex,follow')+'">'+canonical+schema+(verification?'<meta name="google-site-verification" content="'+verification+'">':'')+'<link rel="stylesheet" href="'+sitePath('/style.css')+'"></head><body>'+nav+(demo?'<div class="demo">'+t.preview+'</div>':'')+'<main>'+pages[path]+'</main>'+(['','portfolio','case-studies'].includes(path)&&projects.some(project=>project.cover)?projectPreview:'')+foot+'<script id="site-state" type="application/json">'+state+'</script><script src="'+sitePath('/app.mjs')+'" type="module"></script><script src="'+sitePath('/motion.mjs')+'" type="module"></script></body></html>';
    const dir = 'dist'+routePath(lang,path);
    await mkdir(dir,{recursive:true});
    await writeFile(dir+'index.html',html.replaceAll('↗',arrow));
    if (indexable && !['quote','case-studies'].includes(path)) indexEntries.push({lang,path});
  }
}
await writeFile('dist/index.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>KitaFold</title><meta http-equiv="refresh" content="0; url=./en/">'+(indexable ? '<link rel="canonical" href="'+origin+url('en')+'">' : '<meta name="robots" content="noindex,follow">')+'</head><body><a href="./en/">Continue to KitaFold</a></body></html>');
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+indexEntries.map(({lang,path})=>'<url><loc>'+escape(origin+url(lang,path))+'</loc>'+[...Object.keys(copy),'x-default'].map(l=>'<xhtml:link rel="alternate" hreflang="'+locale(l)+'" href="'+escape(origin+url(l==='x-default'?'en':l,path))+'"/>').join('')+'</url>').join('')+'</urlset>');
await writeFile('dist/robots.txt',indexable?'User-agent: *\nAllow: /\nSitemap: '+origin+sitePath('/sitemap.xml')+'\n':'User-agent: *\nDisallow: /\n');
console.log('Built '+Object.keys(paths).length * Object.keys(copy).length+' localized routes ('+(demo?'simulation':'production configuration')+')');
