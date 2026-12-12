import { icon } from './icons.mjs';
import data from './data.mjs';
import { conversion, quote } from './model.mjs';
const {lang,t,formCopy} = JSON.parse(document.querySelector('#site-state').textContent);
const {catalog,prices,rates,version,demo,contact,countryCurrency,packageNames} = data;
const get = (key,fallback) => {
  try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;}
};
const save = (key,value) => {try {localStorage.setItem(key,JSON.stringify(value));} catch {}};
const usd = cents => 'US$' + (cents / 100).toFixed(2);
const names = Object.fromEntries([...catalog.packages,...catalog.addons,...catalog.services].map(item=>[item.id,packageNames[lang]?.[Number(item.id.slice(1)) - 1] ?? item.name]));
names.uploads = t.products;
const labels = {total:t.total,deposit:t.deposit,balance:t.balance,recurring:t.monthly};
const currencyInput = document.querySelector('#currency');
const inferredCountry = navigator.languages.map(code => {
  try {return new Intl.Locale(code).region;} catch {return undefined;}
}).find(region => countryCurrency[region]);
currencyInput.value = get('kf-currency', 'auto');
if (!currencyInput.value) currencyInput.value = 'auto';
const estimate = cents => {
  const code = currencyInput.value === 'auto' ? countryCurrency[inferredCountry] ?? 'USD' : currencyInput.value;
  if (code === 'USD') return '';
  const value = conversion(cents,code,rates);
  if (!value) return t.localMissing;
  return '≈ '+new Intl.NumberFormat(lang,{style:'currency',currency:code}).format(value.amount)
    +' · '+value.source+' · '+new Date(value.observedAt).toLocaleString(lang);
};
function updateEstimate() {
  for (const element of document.querySelectorAll('[data-cents]')) {
    const cents = Number(element.dataset.cents);
    if (cents > 0) element.nextElementSibling.textContent = estimate(cents);
  }
}
const languagePicker = document.querySelector('#language-picker');
const languageSummary = languagePicker.querySelector('summary');
languagePicker.addEventListener('keydown',event=>{
  if (event.key !== 'Escape' || !languagePicker.open) return;
  event.preventDefault();
  languagePicker.open = false;
  languageSummary.focus();
});
document.addEventListener('click',event=>{
  if (!languagePicker.contains(event.target)) languagePicker.open = false;
});
for (const link of document.querySelectorAll('[data-select]')) {
  link.addEventListener('click',()=>save('kf-input',{...get('kf-input',{}),package:link.dataset.select}));
}
const form = document.querySelector('#quotation');
const node = (tag,value) => {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
};
let snapshot = '';
function updateQuote() {
  if (!form) return;
  const fields = new FormData(form);
  const input = Object.fromEntries(fields);
  input.addons = fields.getAll('addon');
  delete input.addon;
  save('kf-input',input);
  const result = quote(catalog,prices,input);
  const summary = document.querySelector('#summary');
  const glance = document.querySelector('#quote-glance');
  glance.textContent = result.total ? usd(result.total) : result.recurring ? usd(result.recurring) : '';
  const lines = [];
  if (demo) lines.push(t.preview);
  if (input.package) lines.push(names[input.package]+' · '+result.pages+' '+t.pages+' · '+result.languages+' '+t.languages);
  const list = node('ul','');
  for (const item of [...result.oneTime,...result.monthly]) {
    const line = names[item.id]+' × '+item.count+' · '+usd(item.cents);
    lines.push(line);
    list.append(node('li',line));
  }
  const details = node('dl','');
  for (const [key,label] of Object.entries(labels)) {
    const row = node('div','');
    const value = !result[key] && result.custom.length && key !== 'recurring' ? '—' : usd(result[key]);
    row.append(node('dt',label),node('dd',value));
    details.append(row);
    lines.push(label+' '+value);
  }
  summary.replaceChildren(...lines.slice(0,(demo?1:0)+(input.package?1:0)).map(line=>node('p',line)),list,details);
  if (result.custom.length) {
    const line = t.pending+' — '+result.custom.map(id=>names[id]).join(', ');
    summary.append(node('p',line));
    lines.push(line);
  }
  if (result.total > 0) {
    const line = estimate(result.total);
    summary.append(node('p',line));
    if (line) lines.push(line);
  }
  snapshot = ['KitaFold · '+t.review,...lines,version ? 'Pricing version '+version : '',t.localDisclaimer].filter(Boolean).join('\n');
}
if (form) {
  if (matchMedia('(max-width: 670px)').matches) document.querySelector('#quote-panel').open = false;
  const input = get('kf-input',{});
  for (const field of ['package','pages','languages','products','seo','maintenance']) {
    if (input[field] !== undefined) form.elements.namedItem(field).value = input[field];
  }
  for (const item of form.querySelectorAll('[name=addon]')) item.checked = input.addons?.includes(item.value) ?? false;
  form.addEventListener('input',updateQuote);
  form.addEventListener('submit',event=>event.preventDefault());
  for (const button of document.querySelectorAll('[data-action]')) {
    button.addEventListener('click',async () => {
      const feedback = document.querySelector('#quote-feedback');
      feedback.textContent = '';
      if (button.dataset.action === 'reset') {form.reset();updateQuote();}
      if (button.dataset.action === 'print') window.print();
      if (button.dataset.action === 'copy') {
        try {await navigator.clipboard.writeText(snapshot);feedback.textContent = '✓ '+t.copy;}
        catch {const field = node('textarea',snapshot);feedback.replaceChildren(field);field.select();}
      }
    });
  }
  if (contact.whatsapp) {
    const link = node('a','WhatsApp ↗');
    link.className = 'button primary';
    link.insertAdjacentHTML('afterbegin',icon('chat'));
    link.addEventListener('click',()=>link.href = 'https://wa.me/'+contact.whatsapp+'?text='+encodeURIComponent(snapshot));
    link.href = 'https://wa.me/'+contact.whatsapp;
    document.querySelector('#quote-panel').append(link);
  }
}
currencyInput.addEventListener('change',()=>{save('kf-currency',currencyInput.value);updateEstimate();updateQuote();});
updateEstimate();
updateQuote();
document.querySelector('#enquiry')?.addEventListener('submit',event=>{
  event.preventDefault();
  const content = [...new FormData(event.currentTarget)].filter(([,value])=>value).map(([key,value])=>key+': '+value).join('\n');
  const feedback = document.querySelector('#contact-feedback');
  if (contact.email) {
    location.href = 'mailto:'+contact.email+'?subject=KitaFold%20project%20enquiry&body='+encodeURIComponent(content);
    feedback.textContent = formCopy[9];
  } else {
    const href = URL.createObjectURL(new Blob([content],{type:'text/plain'}));
    const link = node('a',formCopy[7]);
    link.href = href;
    link.download = 'kitafold-enquiry.txt';
    feedback.replaceChildren(link);
  }
});

document.querySelector('#request-final')?.addEventListener('click',()=>{
  try {sessionStorage.setItem('kf-quote-draft',snapshot);} catch {}
});
const enquiry = document.querySelector('#enquiry');
if (enquiry) {
  try {
    const draft = sessionStorage.getItem('kf-quote-draft');
    if (draft) {
      enquiry.elements.namedItem('description').value = draft.slice(0,3000);
      sessionStorage.removeItem('kf-quote-draft');
    }
  } catch {}
}

const consent = document.querySelector('#analytics-consent');
if (consent) {
  const consentCopy = {
    en:['Enable analytics','Disable analytics'],zh:['启用分析','停用分析'],ms:['Hidupkan analitik','Matikan analitik'],
    th:['เปิดการวิเคราะห์','ปิดการวิเคราะห์'],vi:['Bật phân tích','Tắt phân tích'],km:['បើកការវិភាគ','បិទការវិភាគ']
  }[lang];
  const enabled = () => get('kf-analytics',false) === true;
  consent.textContent = consentCopy[Number(enabled())];
  consent.addEventListener('click',()=>{save('kf-analytics',!enabled());location.reload();});
  if (enabled()) {
    window.dataLayer = window.dataLayer ?? [];
    const track = (event,properties={}) => window.dataLayer.push({event,...properties});
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id='+data.gtm;
    document.head.append(script);
    const page = location.pathname.split('/')[2];
    if (page === 'portfolio') track('view_portfolio');
    if (['services','website-design','e-commerce','seo','maintenance','saas','ai','landing-page','business-website','booking-website'].includes(page)) track('view_service',{service:page});
    if (form) track('start_quote');
    languagePicker.querySelectorAll('[data-language]').forEach(link=>{
      link.addEventListener('click',()=>track('change_language',{locale:link.dataset.language}));
    });
    currencyInput.addEventListener('change',()=>track('change_currency',{currency:currencyInput.value}));
    document.querySelector('#request-final')?.addEventListener('click',()=>track('complete_quote'));
    document.querySelector('[data-action=copy]')?.addEventListener('click',()=>track('copy_quote'));
    form?.addEventListener('change',event=>{
      if (event.target.name==='addon' && event.target.checked) track('add_feature',{feature_id:event.target.value});
      if (event.target.name==='package' && event.target.value) track('select_package',{package_id:event.target.value});
    });
    for (const link of document.querySelectorAll('a[data-select], a[href^="https://wa.me/"], a[href^="mailto:"]')) {
      link.addEventListener('click',()=>{
        if (link.dataset.select) track('select_package',{package_id:link.dataset.select});
        else track(link.protocol==='mailto:'?'click_email':'click_whatsapp');
      });
    }
    if (contact.email) enquiry?.addEventListener('submit',()=>track('click_email'));
  }
}

for (const gallery of document.querySelectorAll('.portfolio-ui')) {
  const toolbar = gallery.querySelector('.project-filters');
  const buttons = [...toolbar.querySelectorAll('[data-project-filter]')];
  if (buttons.length < 3) continue;
  toolbar.hidden = false;
  toolbar.addEventListener('click',event=>{
    const selected = event.target.closest('[data-project-filter]');
    if (!selected) return;
    const category = selected.dataset.projectFilter;
    for (const button of buttons) button.setAttribute('aria-pressed',String(button === selected));
    for (const card of gallery.querySelectorAll('[data-project-category]')) {
      card.hidden = category !== 'all' && card.dataset.projectCategory !== category;
    }
  });
}

const siteMenu = document.querySelector('.site-menu');
const siteNavigation = document.querySelector('#site-navigation');
const mobileNavigation = matchMedia('(max-width: 670px)');
const setMenuOpen = open => {
  siteMenu.setAttribute('aria-expanded', String(open));
  siteNavigation.inert = mobileNavigation.matches && !open;
};
function adjustNavigation() {
  siteMenu.hidden = !mobileNavigation.matches;
  setMenuOpen(false);
}
adjustNavigation();
mobileNavigation.addEventListener('change', adjustNavigation);
siteMenu.addEventListener('click', () => {
  const open = siteMenu.getAttribute('aria-expanded') !== 'true';
  languagePicker.open = false;
  setMenuOpen(open);
  if (open) siteNavigation.querySelector('a').focus({preventScroll:true});
});
languageSummary.addEventListener('click', () => setMenuOpen(false));
document.addEventListener('click', event => {
  if (!siteNavigation.contains(event.target) && !siteMenu.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || siteMenu.getAttribute('aria-expanded') !== 'true') return;
  setMenuOpen(false);
  siteMenu.focus();
});

const preview = document.querySelector('#project-preview');
if (preview?.showModal) {
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-project-preview]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const cover = link.querySelector('img');
    const image = new Image();
    image.src = link.href;
    image.alt = cover.alt;
    preview.querySelector('h2').textContent = link.closest('.project-card').querySelector('h3').textContent;
    preview.querySelector('figure').replaceChildren(image);
    preview.showModal();
  });
  preview.addEventListener('click', event => {
    if (event.target === preview) preview.close();
  });
}
