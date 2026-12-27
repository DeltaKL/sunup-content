// Reads what aldi.nl itself shows on its product category pages, for the price file.
// Usage: node prices/aldi.mjs <out.json>
// A short, fixed list of public pages that the site's robots.txt leaves open, once a day,
// one at a time. A page that refuses is not worked around: it is simply not read.
import fs from 'node:fs';

const BASE = 'https://www.aldi.nl/producten/';
const PAGES = [
  'aardappels-groente-fruit/aardappelen', 'aardappels-groente-fruit/groenten', 'aardappels-groente-fruit/fruit', 'aardappels-groente-fruit/vers-gesneden-groenten-fruit-en-sla',
  'brood-bakkerij-bakken/dagvers-brood', 'brood-bakkerij-bakken/thuis-afbakbrood',
  'ontbijtgranen-broodbeleg-en-tussendoortjes/ontbijtgranen-muesli', 'ontbijtgranen-broodbeleg-en-tussendoortjes/broodbeleg',
  'zuivel-eieren-boter/verse-zuivel', 'zuivel-eieren-boter/eieren', 'zuivel-eieren-boter/houdbare-zuviel',
  'kaas-vleeswaren/kaas',
  'vlees-vis-vega/kip', 'vlees-vis-vega/vis', 'vlees-vis-vega/vegetarisch-en-vegan',
  'pasta-rijst-internationale-keuken/pasta', 'pasta-rijst-internationale-keuken/rijst', 'pasta-rijst-internationale-keuken/mie--miehoen', 'pasta-rijst-internationale-keuken/couscous--wraps', 'pasta-rijst-internationale-keuken/internationale-keuken',
  'soepen-sauzen-smaakmakers-conserven/groenteconserven', 'soepen-sauzen-smaakmakers-conserven/visconserven',
  'chips--noten/noten--zaden-en-pitten',
  'diepvries/groenten-fruit', 'diepvries/vis',
];

/** Every product object inside the page's own data. */
export function productsIn(html) {
  const data = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
  if (!data) return [];
  const found = [];
  const walk = (o) => {
    if (typeof o === 'string' && (o.startsWith('{') || o.startsWith('['))) { try { walk(JSON.parse(o)); } catch { /* ordinary text */ } return; }
    if (typeof o !== 'object' || o === null) return;
    if (o.productSlug && o.name && typeof o.currentPrice?.priceValue === 'number') {
      found.push({ id: o.productSlug, name: [o.brandName, o.name].filter(Boolean).join(' '), size: o.salesUnit ?? '', eur: o.currentPrice.priceValue });
    }
    Object.values(o).forEach(walk);
  };
  walk(JSON.parse(data[1]));
  return found;
}

const all = new Map();
let refused = 0;
for (const page of PAGES) {
  try {
    const answer = await fetch(`${BASE}${page}.html`, { headers: { 'user-agent': 'sunup-prices (personal shopping list; once a day)' }, signal: AbortSignal.timeout(30_000) });
    if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
    for (const p of productsIn(await answer.text())) all.set(p.id, p);
  } catch (e) {
    console.warn(`Aldi ${page}: ${e.message}`);
    // Several refusals in a row mean the site does not want this: stop asking.
    if (++refused >= 3) break;
  }
  await new Promise((done) => setTimeout(done, 2000));
}
fs.writeFileSync(process.argv[2], JSON.stringify([...all.values()], null, 1));
console.log(`Aldi: ${all.size} products read`);
