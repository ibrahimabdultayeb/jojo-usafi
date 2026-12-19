// Builds docs/content/product-details.csv and docs/content/descriptions-final.csv
// (AUDIT2-D item 6, CONTENT-12).
// CONTENT-12 (Owner decision 19 Dec 2026): label claims are included, quoted exactly as
// printed on THAT product's own label (each label image was opened). Claims are never
// carried from one product to another.
// Usage: node scripts/build-product-details.mjs [rowsWithClaims] [baseCommit]
//   rowsWithClaims: products (in catalogue order) that get claims; the rest keep the old text
//   baseCommit:     git commit holding the pre-CONTENT-12 descriptions-final.csv
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const cat = JSON.parse(fs.readFileSync('src/lib/catalogue/generated/catalogue.json', 'utf8'));
const pub = cat.products.filter((p) => p.publishable);
const limit = Number(process.argv[2] ?? pub.length);
const BASE = process.argv[3] ?? 'c869e36';

const J = (a) => a.join(' | ');

const SAFE_BASE = {
  en: 'Keep out of reach of children. Avoid contact with eyes; if it happens, rinse with plenty of clean water. Do not swallow; if swallowed, rinse the mouth and get medical help. Do not mix with other cleaning products. Store closed in a cool, dry place away from food.',
  sw: 'Weka mbali na watoto. Epuka kugusa macho; likigusa, osha kwa maji safi mengi. Usimeze; ukimeza, suuza mdomo na utafute msaada wa daktari. Usichanganye na bidhaa nyingine za usafi. Hifadhi ikiwa imefungwa mahali pakavu penye ubaridi, mbali na chakula.',
};
const SAFE_BLEACH = {
  en: SAFE_BASE.en.replace('Do not mix with other cleaning products.', 'Never mix with other cleaning products, especially acids or ammonia. Wear gloves and test on a small hidden area of the fabric first.'),
  sw: SAFE_BASE.sw.replace('Usichanganye na bidhaa nyingine za usafi.', 'Usichanganye kamwe na bidhaa nyingine za usafi, hasa asidi au amonia. Vaa glavu na jaribu kwanza kwenye sehemu ndogo isiyoonekana ya kitambaa.'),
};
const SAFE_ACID = {
  en: SAFE_BASE.en.replace('Do not mix with other cleaning products.', 'Never mix with bleach or other cleaning products. Wear gloves. Do not use on surfaces that may be damaged by strong cleaners without testing a small hidden area first.'),
  sw: SAFE_BASE.sw.replace('Usichanganye na bidhaa nyingine za usafi.', 'Usichanganye kamwe na bleach wala bidhaa nyingine za usafi. Vaa glavu. Usitumie kwenye sehemu zinazoweza kuharibika bila kujaribu kwanza kwenye sehemu ndogo isiyoonekana.'),
};
const SAFE_BODY = {
  en: 'For external use only. Keep out of reach of children. Avoid contact with eyes; if it happens, rinse with plenty of clean water. Stop using it if irritation occurs. Do not swallow. Store closed in a cool, dry place.',
  sw: 'Kwa matumizi ya nje tu. Weka mbali na watoto. Epuka kugusa macho; likigusa, osha kwa maji safi mengi. Acha kuitumia ikisababisha muwasho. Usimeze. Hifadhi ikiwa imefungwa mahali pakavu penye ubaridi.',
};
const SAFE_SANITIZER_GEL = {
  en: 'For external use only. Avoid contact with eyes (as printed on the label); if it happens, rinse with plenty of clean water. Keep out of reach of children and away from heat and flames. Do not swallow. Store closed in a cool, dry place.',
  sw: 'Kwa matumizi ya nje tu. Epuka kugusa macho (kama ilivyoandikwa kwenye lebo); likigusa, osha kwa maji safi mengi. Weka mbali na watoto, joto na moto. Usimeze. Hifadhi ikiwa imefungwa mahali pakavu penye ubaridi.',
};
const SAFE_SANITIZER_LIQ = {
  en: SAFE_SANITIZER_GEL.en.replace(' (as printed on the label)', ''),
  sw: SAFE_SANITIZER_GEL.sw.replace(' (kama ilivyoandikwa kwenye lebo)', ''),
};

// c = printed claims [en exactly as on the label, sw translation], headline first.
// x = plain (non-claim) phrases added after the claims (total benefits max 5).
// dc = index of the claim woven into the description.
const F = {
  EP01: {
    c: [['One solution. Every surface.', 'Suluhisho moja. Kila sehemu.']],
    x: [['For floors, tiles, kitchens, bathrooms and surfaces', 'Kwa sakafu, vigae, jikoni, bafuni na sehemu mbalimbali'], ['Multipurpose detergent', 'Sabuni ya matumizi mengi']],
    d: ['Apply to the surface, wipe or scrub, then rinse with clean water.', 'Paka kwenye sehemu, futa au sugua, kisha osha kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP02: {
    c: [['Dishes Done Right, Every Night!', 'Vyombo vinaoshwa sawasawa, kila usiku!']],
    x: [['Dishwashing soap for everyday washing-up', 'Sabuni ya kuosha vyombo kila siku'], ['Comes in several fresh scents', 'Inapatikana kwa harufu kadhaa safi']],
    d: ['Add a little to a wet sponge or to the washing-up water, wash the dishes, then rinse well with clean water.', 'Weka kidogo kwenye sifongo iliyolowa au kwenye maji ya kuoshea, osha vyombo, kisha suuza vizuri kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP03: {
    c: [['10X Germ Killing', '10X kuua vijidudu']],
    x: [['Floor disinfectant', 'Dawa ya kusafisha sakafu (Floor Disinfectant)'], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Apply to the floor with a mop or cloth, then rinse with clean water.', 'Paka kwenye sakafu kwa mop au kitambaa, kisha osha kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP04: {
    c: [['Ultra Power 20X Advanced', 'Ultra Power 20X Advanced'], ['Kills 99.9% of germs', 'Huua 99.9% ya vijidudu'], ['Removes tough stains', 'Huondoa madoa magumu'], ['All round freshness', 'Ubichi wa pande zote'], ['Antibacterial', 'Antibacterial (dhidi ya bakteria)']],
    x: [],
    dc: 1,
    d: ['Apply to the toilet bowl, scrub with a toilet brush, then flush.', 'Paka kwenye choo, sugua kwa brashi ya choo, kisha mwaga maji.'],
    s: SAFE_ACID,
  },
  EP05: {
    c: [['Super Deep Clean', 'Usafi wa kina sana'], ['Powerful Stain Removal', 'Uondoaji madoa wenye nguvu']],
    x: [['Liquid laundry detergent', 'Sabuni ya maji ya kufulia'], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Add to the wash water, wash the clothes, then rinse well with clean water. Follow the dosing printed on the pack.', 'Weka kwenye maji ya kufulia, fua nguo, kisha zisuuze vizuri kwa maji safi. Fuata kipimo kilichoandikwa kwenye kifungashio.'],
    s: SAFE_BASE,
  },
  EP06: {
    c: [['7x Longer Freshness', 'Ubichi unaodumu mara 7 zaidi'], ['Safe to use fabric softener & conditioner', 'Kilainisha na kiyoyozi cha nguo salama kutumia']],
    x: [['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Add to the final rinse water, soak the clothes briefly, then wring and dry. Follow the dosing printed on the pack.', 'Weka kwenye maji ya mwisho ya kusuuza, lowesha nguo kwa muda mfupi, kisha kamua na anika. Fuata kipimo kilichoandikwa kwenye kifungashio.'],
    s: SAFE_BASE,
  },
  EP07: {
    c: [['Whitens Laundry', 'Huweupesha nguo'], ['Removes Stains', 'Huondoa madoa'], ['Kills Germs', 'Huua vijidudu'], ['Gentle on Clothes', 'Laini kwa nguo'], ['Fibre safe: fabrics stay strong wash after wash', 'Salama kwa nyuzi: nguo hubaki imara kufua baada ya kufua']],
    x: [],
    d: ['For laundry only. Add to the wash water as directed on the pack, then rinse clothes well with clean water.', 'Kwa nguo tu. Weka kwenye maji ya kufulia kama ilivyoelekezwa kwenye kifungashio, kisha suuza nguo vizuri kwa maji safi.'],
    s: SAFE_BLEACH,
  },
  EP08: {
    c: [['Brightens Laundry', 'Hung’arisha nguo'], ['Removes Stains', 'Huondoa madoa'], ['Kills Germs', 'Huua vijidudu'], ['Gentle on Clothes', 'Laini kwa nguo'], ['Fibre & color safe: fabrics stay strong wash after wash', 'Salama kwa nyuzi na rangi: nguo hubaki imara kufua baada ya kufua']],
    x: [],
    d: ['For laundry only. Add to the wash water as directed on the pack, then rinse clothes well with clean water.', 'Kwa nguo tu. Weka kwenye maji ya kufulia kama ilivyoelekezwa kwenye kifungashio, kisha suuza nguo vizuri kwa maji safi.'],
    s: SAFE_BLEACH,
  },
  EP09: {
    c: [['Antibacterial Handwash', 'Sabuni ya maji ya kunawa mikono ya antibacterial']],
    x: [['Liquid handwash for everyday use', 'Sabuni ya maji ya kunawa mikono kila siku'], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Wet your hands, apply a small amount, rub well, then rinse with clean water.', 'Lowesha mikono, paka kiasi kidogo, sugua vizuri, kisha osha kwa maji safi.'],
    s: SAFE_BODY,
  },
  EP10: {
    c: [['Triple Moisture Serum', 'Seramu ya unyevu mara tatu'], ['For All Skin Types', 'Kwa aina zote za ngozi']],
    x: [['Shower gel for everyday showering', 'Jeli ya kuoga kwa matumizi ya kila siku']],
    d: ['Apply a small amount to a wet sponge or body, lather, then rinse with clean water.', 'Paka kiasi kidogo kwenye sifongo iliyolowa au mwilini, tengeneza povu, kisha osha kwa maji safi.'],
    s: SAFE_BODY,
  },
  EP12: {
    c: [['Unbeatable streak-free shine', 'Mng’ao usio na kifani, bila michirizi'], ['Leaves a clean, streak-free shine on all your windows, glass and mirrors.', 'Huacha mng’ao safi bila michirizi kwenye madirisha, vioo na vioo vya kujitazama vyako vyote.']],
    x: [['For windows, glass tiles, glass tables and mirrors', 'Kwa madirisha, vigae vya kioo, meza za kioo na vioo']],
    d: ['Apply to the glass and wipe with a clean, dry cloth.', 'Paka kwenye kioo na futa kwa kitambaa safi kikavu.'],
    s: SAFE_BASE,
  },
  EP13: {
    c: [['Removes tough stains', 'Huondoa madoa magumu'], ['Fights odors', 'Hupambana na harufu mbaya']],
    x: [['Drain flow liquid', 'Kimiminika cha kusafisha mifereji']],
    d: ['Use as directed on the pack, then flush the drain with water.', 'Tumia kama ilivyoelekezwa kwenye kifungashio, kisha mwaga maji kwenye mfereji.'],
    s: SAFE_ACID,
  },
  EP14: {
    c: [['The Ultimate Tile Cleaner', 'Kisafishaji bora kabisa cha vigae'], ['Instant limescale removal', 'Huondoa chokaa mara moja'], ['Breaks down tough mineral stains', 'Huvunja madoa magumu ya madini'], ['Restores tile & ceramic shine', 'Hurejesha mng’ao wa vigae na kauri']],
    x: [['Acidic tile and grout cleaner', 'Kisafishaji chenye asidi cha vigae na viungio vyake']],
    dc: 1,
    d: ['Wear gloves. Apply to the tile and grout, scrub, then rinse thoroughly with clean water.', 'Vaa glavu. Paka kwenye vigae na viungio vyake, sugua, kisha suuza vizuri kwa maji safi.'],
    s: SAFE_ACID,
  },
  EP15: {
    c: [['Cleans softens and freshens', 'Husafisha, hulainisha na huburudisha']],
    x: [['Carpet shampoo', 'Shampoo ya mazulia']],
    d: ['Apply to the carpet, work in with a brush or cloth, then remove the residue with clean water.', 'Paka kwenye zulia, sugua kwa brashi au kitambaa, kisha ondoa mabaki kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP16: {
    c: [['Ultra-foaming', 'Povu jingi sana'], ['Cleans easily', 'Husafisha kwa urahisi'], ['Keeps shine', 'Hudumisha mng’ao']],
    x: [['Car wash liquid', 'Kimiminika cha kuosha magari']],
    d: ['Add to water in a bucket, wash the vehicle with a soft sponge, then rinse with clean water.', 'Changanya na maji kwenye ndoo, osha gari kwa sifongo laini, kisha suuza kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP17: {
    c: [['Ultra Strong Degreaser', 'Kiondoa mafuta chenye nguvu kubwa'], ['Ideal for floors • works surface • engines • general cleaning', 'Bora kwa sakafu • sehemu za kazi • injini • usafi wa kawaida']],
    x: [['Grease removal liquid', 'Kimiminika cha kuondoa mafuta']],
    d: ['Apply to the greasy surface, wipe or scrub, then rinse with clean water.', 'Paka kwenye sehemu yenye mafuta, futa au sugua, kisha osha kwa maji safi.'],
    s: SAFE_ACID,
  },
  EP18: {
    c: [['Kills germs in seconds', 'Huua vijidudu ndani ya sekunde'], ['Multisurface formulation', 'Kwa sehemu mbalimbali'], ['No rinse required', 'Hakuna haja ya kusuuza'], ['Odourless & taint free', 'Haina harufu wala kuacha ladha']],
    x: [],
    d: ['Apply to the surface and wipe with a clean cloth. The label says no rinse is required.', 'Paka kwenye sehemu na futa kwa kitambaa safi. Lebo inasema hakuna haja ya kusuuza.'],
    s: SAFE_BASE,
  },
  EP19: {
    c: [['Kills 99.9% of Germs without water', 'Huua 99.9% ya vijidudu bila maji'], ['Moisturizing formula', 'Fomula ya kulainisha ngozi'], ['Soft on skin, fast dry', 'Laini kwenye ngozi, hukauka haraka'], ['Clean hands · Safe life', 'Mikono safi · Maisha salama']],
    x: [],
    d: ['Apply a small amount to dry hands and rub until dry.', 'Paka kiasi kidogo kwenye mikono mikavu na sugua hadi ikauke.'],
    s: SAFE_SANITIZER_GEL,
  },
  EP20: {
    c: [['Kills 99.99% Germs', 'Huua 99.99% ya vijidudu'], ['Super Fast protection for everyone, against germs that cause infection.', 'Ulinzi wa haraka sana kwa kila mtu, dhidi ya vijidudu vinavyosababisha maambukizi.'], ['Trusted by doctors', 'Inaaminiwa na madaktari']],
    x: [['Antiseptic liquid', 'Kimiminika cha antiseptic']],
    d: ['Follow the directions printed on the pack.', 'Fuata maelekezo yaliyoandikwa kwenye kifungashio.'],
    s: SAFE_BASE,
  },
  EP21: {
    c: [['Nourish. Restore. Glow with Lumira', 'Lisha. Rejesha. Ng’aa na Lumira'], ['Deep, long-lasting hydration', 'Unyevu wa kina unaodumu'], ['Lightweight, non-greasy finish', 'Nyepesi, haiachi ulaini wa mafuta'], ['Helps restore skin elasticity', 'Husaidia kurejesha unyumbufu wa ngozi']],
    x: [['Body lotion', 'Losheni ya mwili']],
    d: ['Apply a small amount to clean skin and massage in.', 'Paka kiasi kidogo kwenye ngozi safi na sugua taratibu.'],
    s: SAFE_BODY,
  },
};

// Per-product overrides where THIS label differs from its line (each label was opened).
const O = (sku) => {
  const fam = sku.split('-')[0];
  const base = F[fam];
  let c = base.c;
  let s = base.s;
  let dc = base.dc ?? 0;
  if (fam === 'EP05' && (sku === 'EP05-B02' || sku === 'EP05-B03')) c = [...c, ['Safe on all colours', 'Salama kwa rangi zote']];
  if (fam === 'EP06') {
    const small = sku.endsWith('03'); // 1.5 Litres label
    c = small
      ? [['More than 60 loads', 'Zaidi ya mizigo 60 ya kufua'], ['7x Longer Freshness', 'Ubichi unaodumu mara 7 zaidi'], ['Safe to use fabric softener & conditioner', 'Kilainisha na kiyoyozi cha nguo salama kutumia'], ["Softness So Good, You'll Want to Snuggle!", 'Ulaini mzuri hivi, utataka kuukumbatia!']]
      : [['200 loads', 'Mizigo 200 ya kufua'], ['7x Longer Freshness', 'Ubichi unaodumu mara 7 zaidi'], ['Safe to use fabric softener & conditioner', 'Kilainisha na kiyoyozi cha nguo salama kutumia']];
    dc = 1;
  }
  if (fam === 'EP10') {
    const slogan = { A: ['Pop of fun in every shower!', 'Furaha ya kupasuka kila unapooga!'], B: ['Unleash your inner romance!', 'Fungua mapenzi yaliyo ndani yako!'], C: ['Awaken your senses!', 'Amsha hisia zako!'], D: ['Feel refreshed & alive!', 'Jisikie umeburudika na uko hai!'] }[sku.split('-')[1][0]];
    c = [...c, slogan];
  }
  if (sku === 'EP15-A04') c = [['Bring Every Fibre Back To Life', 'Rudisha kila uzi uwe hai tena']];
  if (sku === 'EP19-B02') {
    c = [['Kills 99.99% of harmful germs', 'Huua 99.99% ya vijidudu hatari'], ['15 seconds fast acting', 'Hufanya kazi kwa sekunde 15 haraka'], ['Moisturizes', 'Hulainisha ngozi']];
    s = SAFE_SANITIZER_LIQ;
  }
  return { c, s, dc, d: base.d, x: base.x };
};

function parseCsv(text) {
  const rows = [];
  let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else f += ch;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}

const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
const quote = (s) => '“' + s + '”';

const oldDetails = parseCsv(execSync(`git show ${BASE}:docs/content/product-details.csv`, { encoding: 'utf8', maxBuffer: 1 << 26 }));
const oldDesc = parseCsv(execSync(`git show ${BASE}:docs/content/descriptions-final.csv`, { encoding: 'utf8', maxBuffer: 1 << 26 }));
const oldDetailBy = Object.fromEntries(oldDetails.slice(1).map((r) => [r[0], r]));
const oldDescBy = Object.fromEntries(oldDesc.slice(1).map((r) => [r[0], r]));

const dLines = ['sku,benefits_en,benefits_sw,directions_en,directions_sw,safety_en,safety_sw,source,claims_used'];
const sLines = ['sku,description_en,description_sw,source'];
let withClaims = 0;
const longOnes = [];
pub.forEach((p, i) => {
  const sku = p.sku;
  const od = oldDetailBy[sku];
  const ods = oldDescBy[sku];
  if (!od || !ods) throw new Error('missing old row ' + sku);
  if (i >= limit) {
    dLines.push([sku, q(od[1]), q(od[2]), q(od[3]), q(od[4]), q(od[5]), q(od[6]), od[7], ''].join(','));
    sLines.push([sku, q(ods[1]), q(ods[2]), ods[3]].join(','));
    return;
  }
  const o = O(sku);
  const bEn = [...o.c.map((x) => quote(x[0])), ...o.x.map((x) => x[0])].slice(0, 5);
  const bSw = [...o.c.map((x) => quote(x[1])), ...o.x.map((x) => x[1])].slice(0, 5);
  if (o.c.length > 5) throw new Error('too many claims ' + sku);
  const used = o.c.slice(0, 5).map((x) => x[0]);
  dLines.push([sku, q(J(bEn)), q(J(bSw)), q(o.d[0]), q(o.d[1]), q(o.s.en), q(o.s.sw), 'label', q('label-claim: ' + J(used))].join(','));
  // description: weave in the single most important printed claim
  const dc = o.c[o.dc] ?? o.c[0];
  const en = ods[1].replace(/ Pack:/, ` The label says ${quote(dc[0])}. Pack:`);
  const sw = ods[2].replace(/ Pakiti:/, ` Lebo inasema ${quote(dc[1])}. Pakiti:`);
  if (en === ods[1] || sw === ods[2]) throw new Error('no Pack marker ' + sku);
  if (en.length > 220 || sw.length > 260) longOnes.push(`${sku} en=${en.length} sw=${sw.length}`);
  sLines.push([sku, q(en), q(sw), 'label'].join(','));
  withClaims++;
});
fs.writeFileSync('docs/content/product-details.csv', dLines.join('\n') + '\n');
fs.writeFileSync('docs/content/descriptions-final.csv', sLines.join('\n') + '\n');
console.log('products with claims:', withClaims, 'of', pub.length);
if (longOnes.length) console.log('long descriptions:', longOnes.join('; '));
