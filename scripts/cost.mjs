import { readFile } from 'node:fs/promises';

const [file] = process.argv.slice(2);
if (!file) throw new Error('Usage: node scripts/cost.mjs <private-estimate.json>');
const input = JSON.parse(await readFile(file,'utf8'));
const amount = (value, name, defaultValue) => {
  const result = value ?? defaultValue;
  if (typeof result !== 'number' || !Number.isFinite(result) || result < 0) {
    throw new Error(name+' must be a nonnegative number');
  }
  return result;
};
const sumFields = (group,fields) => fields.reduce((total,key)=>total+amount(group?.[key],key,0),0);
const hours = sumFields(input.hours,['development','design','communication','revision','testing']);
const costs = sumFields(input.costsMyr,['aiSubscription','aiTokenUsage','imageGeneration','api','hosting','paidTools','other']);
const hourlyRate = amount(input.hourlyRateMyr,'hourlyRateMyr',50);
const contingency = amount(input.contingency,'contingency',0.15);
const targetMargin = amount(input.targetMargin,'targetMargin',0.40);
if (targetMargin >= 1) throw new Error('targetMargin must be less than 1');
const saleUsd = amount(input.saleUsd,'saleUsd',0);
const myrPerUsd = amount(input.verifiedMyrPerUsd,'verifiedMyrPerUsd',0);
if (saleUsd && !myrPerUsd) throw new Error('Provide a verified MYR per USD rate');
const labour = hours*hourlyRate;
const delivery = (labour+costs)*(1+contingency);
const revenue = saleUsd*myrPerUsd;
const profit = revenue-delivery;
const margin = revenue ? profit/revenue : null;
console.log(JSON.stringify({
  hours, labourMyr:labour.toFixed(2), deliveryMyr:delivery.toFixed(2),
  minimumSustainablePriceMyr:(delivery/(1-targetMargin)).toFixed(2),
  revenueMyr:revenue?revenue.toFixed(2):null, profitMyr:revenue?profit.toFixed(2):null,
  estimatedMarginPercent:margin===null?null:(margin*100).toFixed(2),
  belowTargetMargin:margin===null?null:margin<targetMargin
},null,2));
