import { readFile, writeFile } from 'node:fs/promises';
import { ratio, roundRatio } from '../src/model.mjs';

const source = 'Touch ’n Go eWallet';
const read = async path => JSON.parse(await readFile(path,'utf8'));
const [command,input,version] = process.argv.slice(2);
if (command === 'propose' && input && version) {
  const [numerator,denominator] = ratio(input);
  const references = await read('config/internal-myr.json');
  const cents = Object.fromEntries(Object.entries(references).map(([id,myr])=>[id,roundRatio(BigInt(myr)*100n*denominator,numerator)]));
  if (Object.values(cents).some(value=>!Number.isSafeInteger(value)||value<=0)) throw new Error('USD price is out of range');
  console.log(JSON.stringify({version,cents},null,2));
} else if (command === 'rates' && input) {
  const raw = await readFile(input,'utf8');
  const incoming = input.endsWith('.csv') ? raw.trim().split(/\r?\n/).slice(1).map(line=>{
    const [currency,units,myr,batch,observedAt,active] = line.split(',').map(value=>value.trim());
    if (!['true','false'].includes(active)) throw new Error('CSV active must be true or false');
    return {currency,units,myr,batch,observedAt,active:active === "true",source};
  }) : JSON.parse(raw);
  if (!Array.isArray(incoming)||!incoming.length) throw new Error('Provide a nonempty list of rate observations');
  const previous = await read('config/rates.json');
  const now = Date.now();
  const batchKeys = new Set();
  const records = incoming.map(row=>{
    const observed = Date.parse(row.observedAt);
    if (!/^[A-Z]{3}$/.test(row.currency)||!row.batch||!Number.isFinite(observed)||observed>now||row.source!==source||typeof row.active!=='boolean') throw new Error('Invalid rate observation');
    ratio(row.units);
    ratio(row.myr);
    Intl.NumberFormat('en',{style:'currency',currency:row.currency});
    const key = row.currency+'|'+row.batch;
    if (batchKeys.has(key)) throw new Error('Duplicate currency in rate batch');
    batchKeys.add(key);
    return {...row,updatedAt:new Date(now).toISOString()};
  });
  const merged = previous.map(row=>batchKeys.has(row.currency+'|'+row.batch)?{...row,active:false}:row);
  for (const row of records) {
    if (row.active) continue;
    for (const prior of merged) if (prior.currency===row.currency) prior.active=false;
  }
  await writeFile('config/rates.json',JSON.stringify([...records,...merged],null,2)+'\n');
} else {
  console.error('Usage: node scripts/pricing.mjs propose <verified-MYR-per-USD> <price-version> | rates <observations.json-or-csv>');
  process.exitCode = 1;
}
