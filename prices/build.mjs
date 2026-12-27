// Writes ../sunup-prices.json from the checkjebon.nl price data, what aldi.nl showed today and the product table.
// Usage: node prices/build.mjs <supermarkets.json> <date of that file> <supermarkets.json from a month earlier> [aldi.json]
import fs from 'node:fs';

const [nowFile, dated, oldFile, aldiFile] = process.argv.slice(2);
if (!nowFile || !/^\d{4}-\d{2}-\d{2}$/.test(dated ?? '') || !oldFile) throw new Error('usage: build.mjs now.json YYYY-MM-DD month-ago.json');
const read = (f) => Object.fromEntries(JSON.parse(fs.readFileSync(f, 'utf8')).map((s) => [s.n, s.d]));
const now = read(nowFile);
const old = read(oldFile);
const table = JSON.parse(fs.readFileSync(new URL('./products.json', import.meta.url), 'utf8'));
const SHOPS = { jumbo: 'Jumbo', lidl: 'Lidl', spar: 'SPAR' };

const shops = {};
for (const [id, name] of Object.entries(SHOPS)) {
  // A shop whose prices have not moved in a month is no longer being read: leave it out.
  const before = new Map((old[id] ?? []).map((p) => [p.l, p.p]));
  if (!(now[id] ?? []).some((p) => before.has(p.l) && before.get(p.l) !== p.p)) { console.warn(`${name}: prices look stale, left out`); continue; }
  const items = {};
  for (const [key, byShop] of Object.entries(table)) {
    // The first listed product that is still sold wins; the rest stand in for it.
    for (const [product, per, size] of byShop[id] ?? []) {
      const found = now[id]
        .filter((p) => p.n === product && (!size || p.s === size) && p.p >= 0.1 && p.p < 50)
        .sort((a, b) => a.p - b.p)[0];
      if (!found) continue;
      items[key] = { n: product, eur: Math.round(found.p * 100) / 100, per };
      break;
    }
    if (byShop[id]?.length && !items[key]) console.warn(`${name}: nothing found for ${key}`);
  }
  if (Object.keys(items).length) shops[id] = { name, items };
}
// Aldi is not in checkjebon: its own pages, read by aldi.mjs. Products are matched by the address of their page.
const target = new URL('../sunup-prices.json', import.meta.url);
const today = new Date().toISOString().slice(0, 10);
const aldi = new Map((aldiFile && fs.existsSync(aldiFile) ? JSON.parse(fs.readFileSync(aldiFile, 'utf8')) : []).map((p) => [p.id, p]));
const fromAldi = {};
for (const [key, byShop] of Object.entries(table)) {
  for (const [id, per] of byShop.aldi ?? []) {
    const p = aldi.get(id);
    if (!p || !(p.eur >= 0.1 && p.eur < 50)) continue;
    fromAldi[key] = { n: `Aldi ${p.name}${p.size ? `, ${p.size}` : ''}`, eur: Math.round(p.eur * 100) / 100, per };
    break;
  }
  if (byShop.aldi?.length && aldi.size && !fromAldi[key]) console.warn(`Aldi: nothing found for ${key}`);
}
if (Object.keys(fromAldi).length >= 20) shops.aldi = { name: 'Aldi', dated: today, items: fromAldi };
else {
  // Not read today: what was read before stays under its own date, for a month at most.
  let before;
  try { before = JSON.parse(fs.readFileSync(target, 'utf8')).shops?.aldi; } catch { before = undefined; }
  if (before?.dated && Date.parse(today) - Date.parse(before.dated) <= 30 * 86_400_000) shops.aldi = before;
  console.warn('Aldi: not read today');
}
if (!Object.keys(shops).length) throw new Error('No shop has current prices; the old file is kept');

fs.writeFileSync(target, `${JSON.stringify({ v: 1, dated, source: 'checkjebon.nl; Aldi from aldi.nl', shops }, null, 1)}\n`);
for (const s of Object.values(shops)) console.log(`${s.name}: ${Object.keys(s.items).length} priced`);
