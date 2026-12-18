import fs from 'node:fs';

const cat = JSON.parse(fs.readFileSync('src/lib/catalogue/generated/catalogue.json', 'utf8'));
const brandName = Object.fromEntries(cat.brands.map((b) => [b.id, b.name ?? b.id]));
const bySku = Object.fromEntries(cat.products.map((p) => [p.sku, p]));

const NEW = 'SINV-00243 (19 Nov 2026)';
const OLD = 'Invoice 00002 (6 Jul 2026)';

// [sku, cost, invoice, match, note]
const rows = [];
const add = (skus, cost, inv, match, note) => skus.forEach((s) => rows.push([s, cost, inv, match, note]));

add(['EP02-A02', 'EP02-B02'], 7700, NEW, 'exact', 'Chap Chap Dishwashing Liquid 5L');
add(['EP01-A02', 'EP01-B02'], 7700, NEW, 'exact', 'Multix Multipurpose Detergent 5L');
add(['EP04-B02'], 13700, NEW, 'exact', 'Quack Toilet Cleaner Lavender Breeze 5L');
add(['EP17-A02'], 13100, NEW, 'exact', 'Ecoplus Greez Off Degreaser 5L');

add(['EP04-A02', 'EP04-C02', 'EP04-D02'], 20000, OLD, 'generic', 'Invoice line "QUACK TOILET CLEANER 5LT" has no scent; applied to the 5L scents with no newer price');
add(['EP14-A02'], 14400, OLD, 'exact', 'ZERO STAIN 5LT');
add(['EP02-C02', 'EP02-D02'], 8000, OLD, 'generic', 'Invoice line "CHAP CHAP 5LT" has no scent; applied to the 5L scents with no newer price');
add(['EP12-A02'], 17600, OLD, 'ambiguous', 'Invoice says only "KRYSTAL 5LT"; catalogue has one Krystal 5L (Window & Glass Cleaner). Confirm it is the same product');
add(['EP07-A02', 'EP07-B02', 'EP07-C02'], 8000, OLD, 'generic', 'Invoice line "WIN BLEACH 5LT" has no scent; applied to all Win Bleach 5L scents');
add(['EP10-B02'], 16000, OLD, 'ambiguous', 'Invoice says "BUBBLES R.ROSE"; assumed to be "Romantic" shower gel. Confirm');
add(['EP10-C02'], 16000, OLD, 'exact', 'BUBBLES AQUA SPLASH 5LT');
add(['EP16-A02'], 16000, OLD, 'exact', 'SIMBA 5LT (car wash shampoo)');
add(['EP03-B02'], 9600, OLD, 'exact', 'FLAX PINE 5LT');
add(['EP03-A02'], 9600, OLD, 'exact', 'FLAX LAVENDER 5LT');
add(['EP05-B02'], 12800, OLD, 'exact', 'OZONE WHITE 5LT = White Breeze');
add(['EP05-A02'], 12800, OLD, 'exact', 'OZONE OCEAN 5LT = Ocean Breeze');
add(['EP10-A02'], 16000, OLD, 'exact', 'BUBBLES BUBBLEGUM 5LT');
add(['EP01-C02', 'EP01-D02'], 8000, OLD, 'generic', 'Invoice line "MULTIX 5LT" has no scent; applied to the 5L scents with no newer price');
add(['EP02-A06', 'EP02-B06', 'EP02-C06', 'EP02-D06'], 2000, OLD, 'generic', 'Invoice line "CHAP CHAP 750ML" has no scent; applied to all Chap Chap 750ML scents');
add(['EP05-A03'], 4800, OLD, 'exact', 'OZONE OCEAN 1500ML = Ocean Breeze');
add(['EP04-D06'], 4000, OLD, 'exact', 'QUACK PINE 750ML');
add(['EP04-A06'], 4000, OLD, 'exact', 'QUACK OCEAN 750ML');
add(['EP04-B06'], 4000, OLD, 'exact', 'QUACK LAVENDER 750ML');
add(['EP07-A06', 'EP07-B06', 'EP07-C06'], 2000, OLD, 'generic', 'Invoice line "WIN 750ML" has no scent; applied to all Win Bleach 750ML scents');

const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
const seen = new Set();
const lines = ['sku,product,unit_cost_tzs,source_invoice,match,note'];
for (const [sku, cost, inv, match, note] of rows) {
  if (!bySku[sku]) throw new Error('unknown sku ' + sku);
  if (seen.has(sku)) throw new Error('duplicate sku ' + sku);
  seen.add(sku);
  const p = bySku[sku];
  lines.push([sku, q(`${brandName[p.brandId]} ${p.family} ${p.packSize}`), cost, q(inv), match, q(note)].join(','));
}
fs.mkdirSync('docs/content/cost-draft', { recursive: true });
fs.writeFileSync('docs/content/cost-draft/cost-draft.csv', lines.join('\n') + '\n');

const missing = {};
for (const p of cat.products) {
  if (seen.has(p.sku)) continue;
  (missing[brandName[p.brandId]] ??= []).push(`${p.sku} (${p.family} ${p.packSize})`);
}
const missingCount = cat.products.length - seen.size;
const count = (m) => rows.filter((r) => r[3] === m).length;
const missingText = Object.keys(missing)
  .sort()
  .map((b) => `**${b}** (${missing[b].length}): ${missing[b].join('; ')}`)
  .join('\n\n');

const readme = `# Draft cost prices for approval

Prepared from two Mushus Group supplier invoices. **Nothing has been loaded into any database.** This is a draft for the Owner to check.

## What is in the file

\`cost-draft.csv\` has **${seen.size} products with a draft cost** out of ${cat.products.length} in the catalogue. **${missingCount} have no cost yet.**

- Prices are in Tanzanian shillings, **VAT-inclusive**, and are **per bottle / per piece**.
- If a product is on both invoices, the newer one (SINV-00243, 19 Nov 2026) wins over the older one (Invoice 00002, 6 Jul 2026, 20% discount already included in those prices).
- Match types: **exact** = ${count('exact')} products (brand, size and scent all match); **generic** = ${count('generic')} products (the invoice line had no scent, e.g. "CHAP CHAP 5LT", so the same price is used for every scent that has no newer price); **ambiguous** = ${count('ambiguous')} products (please confirm below).
- No price was guessed. A product with no invoice line is simply left out.

## Please confirm (ambiguous)

- **EP12-A02 Krystal Window & Glass Cleaner 5L - 17,600.** The invoice only says "KRYSTAL 5LT". It is the only Krystal 5L in the catalogue, so it probably matches, but please confirm.
- **EP10-B02 Bubbles Shower Gel Romantic 5L - 16,000.** The invoice says "BUBBLES R.ROSE". We assumed R.ROSE means Romantic. Please confirm.

## Invoice lines we could not match to any product

- **SILK V.JASMINE 5LT, SILK LIMETTE 5LT, SILK E.LAVENDER 5LT (16,000 each).** There is no "Silk" brand in the catalogue, so these were not used. If Silk is a new product, it needs to be added to the catalogue first.
- Ozone, Quack, Win, Chap Chap and Multix generic lines were applied as described in the note column of the CSV.

## Products with no cost yet (${missingCount}), by brand

Please fill these in from your other invoices.

${missingText}

## How to load the CSV

The file starts with the column \`sku\` and \`unit_cost_tzs\`, plus \`note\`, which is the format of the bulk cost upload in the admin. The extra columns (\`product\`, \`source_invoice\`, \`match\`) are there to help you review. Remove them, or keep only \`sku\`, \`unit_cost_tzs\` and \`note\`, if the upload page rejects extra columns. Review and edit the prices first, then upload.
`;
fs.writeFileSync('docs/content/cost-draft/README.md', readme);
console.log(seen.size, missingCount, count('exact'), count('generic'), count('ambiguous'));
