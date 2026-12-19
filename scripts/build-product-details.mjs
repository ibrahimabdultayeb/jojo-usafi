// Builds docs/content/product-details.csv from per-family wording (AUDIT2-D item 6).
// Usage: node scripts/build-product-details.mjs [maxRows]
import fs from 'node:fs';

const cat = JSON.parse(fs.readFileSync('src/lib/catalogue/generated/catalogue.json', 'utf8'));
const pub = cat.products.filter((p) => p.publishable);
const limit = Number(process.argv[2] ?? pub.length);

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
const SAFE_SANITIZER = {
  en: 'For external use only. Avoid contact with eyes (as printed on the label); if it happens, rinse with plenty of clean water. Keep out of reach of children and away from heat and flames. Do not swallow. Store closed in a cool, dry place.',
  sw: 'Kwa matumizi ya nje tu. Epuka kugusa macho (kama ilivyoandikwa kwenye lebo); likigusa, osha kwa maji safi mengi. Weka mbali na watoto, joto na moto. Usimeze. Hifadhi ikiwa imefungwa mahali pakavu penye ubaridi.',
};

// family key = SKU prefix before the dash (e.g. EP01). Overrides by full SKU below.
const F = {
  EP01: {
    src: 'label',
    b: [['Multipurpose detergent', 'Sabuni ya matumizi mengi'], ['For floors, tiles, kitchens, bathrooms and surfaces', 'Kwa sakafu, vigae, jikoni, bafuni na sehemu mbalimbali'], ['One product for many surfaces', 'Bidhaa moja kwa sehemu nyingi']],
    d: ['Apply to the surface, wipe or scrub, then rinse with clean water.', 'Paka kwenye sehemu, futa au sugua, kisha osha kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP02: {
    src: 'label',
    b: [['Dishwashing soap for everyday washing-up', 'Sabuni ya kuosha vyombo kila siku'], ['Comes in several fresh scents', 'Inapatikana kwa harufu kadhaa safi']],
    d: ['Add a little to a wet sponge or to the washing-up water, wash the dishes, then rinse well with clean water.', 'Weka kidogo kwenye sifongo iliyolowa au kwenye maji ya kuoshea, osha vyombo, kisha suuza vizuri kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP03: {
    src: 'label',
    b: [['Floor cleaner for everyday mopping', 'Kisafishaji cha sakafu kwa kudeki kila siku'], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Apply to the floor with a mop or cloth, then rinse with clean water.', 'Paka kwenye sakafu kwa mop au kitambaa, kisha osha kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP04: {
    src: 'label',
    b: [['Toilet cleaner', 'Kisafishaji cha choo'], ["Label says: removes tough stains", "Lebo inasema: huondoa madoa magumu"], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Apply to the toilet bowl, scrub with a toilet brush, then flush.', 'Paka kwenye choo, sugua kwa brashi ya choo, kisha mwaga maji.'],
    s: SAFE_ACID,
  },
  EP05: {
    src: 'label',
    b: [['Liquid laundry detergent', 'Sabuni ya maji ya kufulia'], ["Label says: super deep clean and powerful stain removal", "Lebo inasema: usafi wa kina na uondoaji madoa wenye nguvu"], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Add to the wash water, wash the clothes, then rinse well with clean water. Follow the dosing printed on the pack.', 'Weka kwenye maji ya kufulia, fua nguo, kisha zisuuze vizuri kwa maji safi. Fuata kipimo kilichoandikwa kwenye kifungashio.'],
    s: SAFE_BASE,
  },
  EP06: {
    src: 'label',
    b: [['Fabric softener and conditioner', 'Kilainisha nguo'], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Add to the final rinse water, soak the clothes briefly, then wring and dry. Follow the dosing printed on the pack.', 'Weka kwenye maji ya mwisho ya kusuuza, lowesha nguo kwa muda mfupi, kisha kamua na anika. Fuata kipimo kilichoandikwa kwenye kifungashio.'],
    s: SAFE_BASE,
  },
  EP07: {
    src: 'label',
    b: [['Liquid bleach for laundry', 'Bleach ya maji ya nguo'], ["Label says: whitens laundry and removes stains", "Lebo inasema: hung'arisha nguo nyeupe na kuondoa madoa"]],
    d: ['For laundry only. Add to the wash water as directed on the pack, then rinse clothes well with clean water.', 'Kwa nguo tu. Weka kwenye maji ya kufulia kama ilivyoelekezwa kwenye kifungashio, kisha suuza nguo vizuri kwa maji safi.'],
    s: SAFE_BLEACH,
  },
  EP08: {
    src: 'label',
    b: [['Colour-safe liquid bleach for laundry', 'Bleach ya maji kwa nguo za rangi'], ["Label says: brightens laundry and removes stains", "Lebo inasema: hung'arisha nguo na kuondoa madoa"]],
    d: ['For laundry only. Add to the wash water as directed on the pack, then rinse clothes well with clean water.', 'Kwa nguo tu. Weka kwenye maji ya kufulia kama ilivyoelekezwa kwenye kifungashio, kisha suuza nguo vizuri kwa maji safi.'],
    s: SAFE_BLEACH,
  },
  EP09: {
    src: 'label',
    b: [['Liquid handwash for everyday use', 'Sabuni ya maji ya kunawa mikono kila siku'], ['Choice of scents', 'Chaguo la harufu mbalimbali']],
    d: ['Wet your hands, apply a small amount, rub well, then rinse with clean water.', 'Lowesha mikono, paka kiasi kidogo, sugua vizuri, kisha osha kwa maji safi.'],
    s: SAFE_BODY,
  },
  EP10: {
    src: 'label',
    b: [['Shower gel for everyday showering', 'Jeli ya kuoga kwa matumizi ya kila siku'], ['Choice of fragrances', 'Chaguo la harufu mbalimbali']],
    d: ['Apply a small amount to a wet sponge or body, lather, then rinse with clean water.', 'Paka kiasi kidogo kwenye sifongo iliyolowa au mwilini, tengeneza povu, kisha osha kwa maji safi.'],
    s: SAFE_BODY,
  },
  EP12: {
    src: 'label',
    b: [['For windows, glass tiles, glass tables and mirrors', 'Kwa madirisha, vigae vya kioo, meza za kioo na vioo'], ["Label says: leaves a clean, streak-free shine", "Lebo inasema: huacha kung'aa bila michirizi"]],
    d: ['Apply to the glass and wipe with a clean, dry cloth.', 'Paka kwenye kioo na futa kwa kitambaa safi kikavu.'],
    s: SAFE_BASE,
  },
  EP13: {
    src: 'label',
    b: [['Drain flow liquid', 'Kimiminika cha kusafisha mifereji'], ['Label mentions: removes tough stains and fights odours', 'Lebo inataja: huondoa madoa magumu na harufu mbaya']],
    d: ['Use as directed on the pack, then flush the drain with water.', 'Tumia kama ilivyoelekezwa kwenye kifungashio, kisha mwaga maji kwenye mfereji.'],
    s: SAFE_ACID,
  },
  EP14: {
    src: 'label',
    b: [['Acidic tile and grout cleaner', 'Kisafishaji chenye asidi cha vigae na viungio vyake'], ['Label says: instant limescale removal', 'Lebo inasema: huondoa chokaa mara moja'], ['Label says: restores tile and ceramic shine', "Lebo inasema: hurejesha mng'ao wa vigae na kauri"]],
    d: ['Wear gloves. Apply to the tile and grout, scrub, then rinse thoroughly with clean water.', 'Vaa glavu. Paka kwenye vigae na viungio vyake, sugua, kisha suuza vizuri kwa maji safi.'],
    s: SAFE_ACID,
  },
  EP15: {
    src: 'label',
    b: [['Carpet shampoo', 'Shampoo ya mazulia'], ['Label says: cleans, softens and freshens', 'Lebo inasema: husafisha, hulainisha na huburudisha']],
    d: ['Apply to the carpet, work in with a brush or cloth, then remove the residue with clean water.', 'Paka kwenye zulia, sugua kwa brashi au kitambaa, kisha ondoa mabaki kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP16: {
    src: 'label',
    b: [['Car wash liquid', 'Kimiminika cha kuosha magari'], ['Label says: ultra-foaming, cleans easily, keeps shine', "Lebo inasema: povu jingi, husafisha kwa urahisi, hudumisha mng'ao"]],
    d: ['Add to water in a bucket, wash the vehicle with a soft sponge, then rinse with clean water.', 'Changanya na maji kwenye ndoo, osha gari kwa sifongo laini, kisha suuza kwa maji safi.'],
    s: SAFE_BASE,
  },
  EP17: {
    src: 'label',
    b: [['Ultra strong degreaser', 'Kiondoa mafuta chenye nguvu'], ['Label says: ideal for floors, work surfaces, engines and general cleaning', 'Lebo inasema: bora kwa sakafu, sehemu za kazi, injini na usafi wa kawaida']],
    d: ['Apply to the greasy surface, wipe or scrub, then rinse with clean water.', 'Paka kwenye sehemu yenye mafuta, futa au sugua, kisha osha kwa maji safi.'],
    s: SAFE_ACID,
  },
  EP18: {
    src: 'label',
    b: [['Multisurface formulation', 'Kwa sehemu mbalimbali'], ['Label says: no rinse required', 'Lebo inasema: hakuna haja ya kusuuza'], ['Label says: odourless and taint free', 'Lebo inasema: haina harufu wala kuacha ladha']],
    d: ['Apply to the surface and wipe with a clean cloth. The label says no rinse is required.', 'Paka kwenye sehemu na futa kwa kitambaa safi. Lebo inasema hakuna haja ya kusuuza.'],
    s: SAFE_BASE,
  },
  EP19: {
    src: 'label',
    b: [['Hand sanitizer gel', 'Jeli ya kusafisha mikono'], ['Label says: used without water', 'Lebo inasema: hutumika bila maji'], ['Label says: fast dry', 'Lebo inasema: hukauka haraka']],
    d: ['Apply a small amount to dry hands and rub until dry.', 'Paka kiasi kidogo kwenye mikono mikavu na sugua hadi ikauke.'],
    s: SAFE_SANITIZER,
  },
  EP20: {
    src: 'category-standard',
    b: [['Antiseptic liquid', 'Kimiminika cha antiseptic']],
    d: ['Follow the directions printed on the pack.', 'Fuata maelekezo yaliyoandikwa kwenye kifungashio.'],
    s: SAFE_BASE,
  },
  EP21: {
    src: 'label',
    b: [['Body lotion', 'Losheni ya mwili'], ["Label says: deep, long-lasting hydration", 'Lebo inasema: unyevu wa kina unaodumu'], ['Label says: lightweight, non-greasy finish', 'Lebo inasema: nyepesi, haina ulaini wa mafuta']],
    d: ['Apply a small amount to clean skin and massage in.', 'Paka kiasi kidogo kwenye ngozi safi na sugua taratibu.'],
    s: SAFE_BODY,
  },
};

// Variants whose own label was not opened: wording kept family-generic.
const GENERIC_ONLY = new Set(['EP19-B02']);

const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
const lines = ['sku,benefits_en,benefits_sw,directions_en,directions_sw,safety_en,safety_sw,source'];
for (const p of pub.slice(0, limit)) {
  const fam = F[p.sku.split('-')[0]];
  if (!fam) throw new Error('no family for ' + p.sku);
  const src = GENERIC_ONLY.has(p.sku) ? 'category-standard' : fam.src;
  const bEn = J(fam.b.map((x) => x[0]));
  const bSw = J(fam.b.map((x) => x[1]));
  if (fam.b.length > 4) throw new Error('too many benefits');
  lines.push([p.sku, q(bEn), q(bSw), q(fam.d[0]), q(fam.d[1]), q(fam.s.en), q(fam.s.sw), src].join(','));
}
fs.writeFileSync('docs/content/product-details.csv', lines.join('\n') + '\n');
console.log(lines.length - 1, 'rows of', pub.length);
