import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { quote, conversion, countryCurrency, quantity } from '../src/model.mjs';

const read = async path => JSON.parse(await readFile(new URL(path,import.meta.url)));
const catalog = await read('../config/catalog.json');
const prices = {
  p1:9975,p4:37475,p7:62475,'additional-standard-page':4975,'additional-language':2475,
  'seo-growth':22475,'standard-maintenance':4975,'whatsapp-button':975,'payment-gateway':9975,
  'additional-5-products':1475,'additional-20-products':4975,'additional-50-products':11225,'additional-100-products':19975
};
const business = {package:'p4',pages:1,languages:2};
const now = Date.parse('2026-12-01T12:00:00Z');
const batch = (myr=4) => [['USD',1,myr],['VND',10000,1.6]].map(([currency,units,myr])=>({
  currency,units,myr,active:true,batch:'test',source:'Simulated fixture',observedAt:new Date(now).toISOString()
}));

test('landing page deposit and included WhatsApp',()=>{
  const result = quote(catalog,prices,{package:'p1',addons:['whatsapp-button','whatsapp-button']});
  assert.deepEqual([result.total,result.deposit,result.balance],[9975,4988,4987]);
});
test('business package with one extra page and language',()=>{
  const result = quote(catalog,prices,business);
  assert.deepEqual([result.pages,result.total,result.deposit,result.balance],[6,57300,28650,28650]);
});
test('monthly services remain separate, including standalone purchases',()=>{
  const services = {seo:'seo-growth',maintenance:'standard-maintenance'};
  const result = quote(catalog,prices,{...business,...services});
  assert.equal(result.total,57300);
  assert.equal(result.recurring,27450);
  assert.equal(quote(catalog,prices,services).deposit,0);
});
test('VND normalization',()=>assert.equal(conversion(57300,'VND',batch(),now).amount,14325000));
test('new FX batch changes MYR and VND estimates only',()=>{
  assert.equal(conversion(57300,'MYR',batch(4.2),now).amount,2406.60);
  assert.equal(conversion(57300,'VND',batch(4.2),now).amount,15041250);
  assert.equal(quote(catalog,prices,business).total,57300);
});
test('e-commerce computes cheapest uploads and deduplicates gateway',()=>{
  const result = quote(catalog,prices,{package:'p7',languages:3,products:40,addons:['payment-gateway']});
  assert.deepEqual([result.total,result.deposit,result.balance],[92200,46100,46100]);
});
test('missing, stale, mixed, invalid and future rates do not convert',()=>{
  assert.equal(conversion(57300,'VND',[],now),null);
  assert.equal(conversion(57300,'VND',batch(),now+86400001),null);
  assert.equal(conversion(57300,'VND',batch(),now-1),null);
  const [base,target] = batch();
  assert.equal(conversion(57300,'VND',[base,{...target,batch:'old'}],now),null);
  assert.equal(conversion(57300,'VND',[base,{...target,myr:0}],now),null);
  assert.equal(countryCurrency.ZZ,undefined);
});
test('invalid quantities, unapproved prices and custom items stay safe',()=>{
  assert.equal(quantity('-2'),0);
  assert.equal(quantity('NaN'),0);
  assert.equal(quantity(Infinity),0);
  const result = quote(catalog,{}, {...business, addons:['professional-translation']});
  assert.deepEqual(result.custom,['p4','additional-standard-page','additional-language','professional-translation']);
  assert.equal(result.total,0);
});
