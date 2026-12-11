export const countryCurrency = {
  MY:'MYR', SG:'SGD', VN:'VND', TH:'THB', KH:'KHR', CN:'CNY', ID:'IDR',
  PH:'PHP', IN:'INR', AU:'AUD', GB:'GBP', US:'USD', JP:'JPY', KR:'KRW',
  HK:'HKD', CA:'CAD', AT:'EUR', BE:'EUR', DE:'EUR', ES:'EUR', FI:'EUR',
  FR:'EUR', GR:'EUR', IE:'EUR', IT:'EUR', NL:'EUR', PT:'EUR', SK:'EUR',
  SI:'EUR', HR:'EUR', CY:'EUR', EE:'EUR', LT:'EUR', LV:'EUR', LU:'EUR', MT:'EUR', BG:'EUR'
};

export function quantity(value, max = 1000) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(max, Math.trunc(number))) : 0;
}

export function ratio(value) {
  const match = /^(\d{1,16})(?:\.(\d{1,12}))?$/.exec(String(value));
  if (!match) throw new Error('Expected a positive decimal');
  const [, whole, fraction = ''] = match;
  const numerator = BigInt(whole + fraction);
  if (!numerator) throw new Error('Expected a positive decimal');
  return [numerator, 10n ** BigInt(fraction.length)];
}

export function roundRatio(numerator, denominator) {
  return Number((2n * numerator + denominator) / (2n * denominator));
}

export function conversion(cents, currency, rates, now = Date.now(), maxAge = 86400000) {
  if (currency === 'USD') return null;
  const valid = row => {
    const time = Date.parse(row.observedAt);
    return row.active === true && row.batch && time <= now && now - time <= maxAge;
  };
  const usd = [...rates].filter(row => row.currency === 'USD' && valid(row))
    .sort((a,b) => Date.parse(b.observedAt) - Date.parse(a.observedAt))[0];
  if (!usd) return null;
  const target = currency === 'MYR' ? { units: 1, myr: 1 }
    : rates.find(row => row.currency === currency && row.batch === usd.batch && row.source === usd.source && valid(row));
  if (!target) return null;
  try {
    const [am, ad] = ratio(usd.myr);
    const [au, aud] = ratio(usd.units);
    const [bm, bd] = ratio(target.myr);
    const [bu, bud] = ratio(target.units);
    const digits = new Intl.NumberFormat('en', {style:'currency', currency}).resolvedOptions().maximumFractionDigits;
    const minor = roundRatio(BigInt(cents) * am * aud * bd * bu * 10n ** BigInt(digits), 100n * ad * au * bm * bud);
    return { amount: minor / 10 ** digits, source: usd.source, observedAt: usd.observedAt };
  } catch {
    return null;
  }
}

export function uploadCost(count, prices) {
  const sizes = [5, 20, 50, 100];
  const offers = sizes.map(size => [size, prices['additional-' + size + '-products']])
    .filter(([, price]) => Number.isSafeInteger(price) && price > 0);
  if (!offers.length) return null;
  const costs = Array(count + 1).fill(Infinity);
  costs[0] = 0;
  for (let remaining = 1; remaining <= count; remaining++) {
    costs[remaining] = Math.min(...offers.map(([size, price]) => price + costs[Math.max(0, remaining - size)]));
  }
  return costs[count];
}

export function quote(catalog, prices, input) {
  const pkg = catalog.packages.find(item => item.id === input.package);
  const pageCount = pkg ? quantity(input.pages, 100) : 0;
  const pages = (pkg?.pages ?? 0) + pageCount;
  const languages = Math.max(1, quantity(input.languages, 6));
  const oneTime = [], monthly = [], custom = [];
  function add(id, count, destination = oneTime) {
    if (!count) return;
    if (Number.isSafeInteger(prices[id]) && prices[id] > 0) destination.push({id,count,cents:prices[id] * count});
    else custom.push(id);
  }
  if (pkg) add(pkg.id, 1);
  add('additional-standard-page', pageCount);
  add('additional-language', pages * (languages - 1));
  const options = new Set(input.addons ?? []);
  const included = new Set(pkg?.included ?? []);
  for (const item of catalog.addons) {
    if (!options.has(item.id) || included.has(item.id) || /^additional-(standard-page|language|\d+-products)$/.test(item.id)) continue;
    const translation = /translation/.test(item.id);
    const count = translation ? pages * (languages - 1) : 1;
    if (!count) continue;
    if (item.kind === 'fixed') add(item.id, count);
    else custom.push(item.id);
  }
  for (const item of catalog.services) {
    if (item.id !== input.seo && item.id !== input.maintenance) continue;
    if (item.group !== 'SEO' && item.group !== 'Maintenance') continue;
    add(item.id, 1, item.kind === 'monthly' ? monthly : oneTime);
  }
  const extraProducts = Math.max(0, quantity(input.products) - (pkg?.products ?? 0));
  if (extraProducts) {
    const cost = uploadCost(extraProducts, prices);
    if (cost === null) custom.push('uploads');
    else oneTime.push({id:'uploads',count:extraProducts,cents:cost});
  }
  const total = oneTime.reduce((sum,item) => sum + item.cents, 0);
  const deposit = Math.floor((total + 1) / 2);
  return {pages,languages,oneTime,monthly,custom,total,deposit,balance:total - deposit,recurring:monthly.reduce((sum,item) => sum + item.cents,0)};
}
