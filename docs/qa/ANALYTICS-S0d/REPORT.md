# ANALYTICS S0d: Safer search vocabulary — report

*Local only. No live database, no push, no deployment.*

## 1. What changed, in plain words

When a shopper searches the website, the analytics keep the search words **only if every word
is a known shop word**. Otherwise the search is still counted, but as "unlabelled", and what was
typed is thrown away on the shop's own server before anything is stored. That is what keeps a
name or a phone number typed into the search box out of the data.

Before this slice the known-word list was a short line of about 150 words inside the code. It did
not even know the shop's own brands: **not one of the 201 product names, as written on the
shelf, was labelled**, and neither was "Quack", "Ozone", "5LT", *dawa ya mbu* or broom. So the
"Searches with no results" panel, and S17's "Ideas to stock" after it, could see almost nothing.

Now the known words come from two places:

| Source | What it holds | Where it lives |
|---|---|---|
| **Reviewed list** | 528 lines: English and Kiswahili household-cleaning and personal-care words, pests, rooms, scents, packs, brands Tanzanian shoppers search for, common spellings and mixes; plus 21 "never kept" names | [`src/lib/analytics/search-words.txt`](../../../src/lib/analytics/search-words.txt), plain text with a short header explaining the rule |
| **Catalogue words** | Every brand, category, product name, scent and pack type in the product catalogue, picked up automatically | Built from `src/lib/catalogue/generated/catalogue.json` into [`generated/search-words.json`](../../../src/lib/analytics/generated/search-words.json) |

Files changed: [`search.ts`](../../../src/lib/analytics/search.ts) (the rule),
[`search.test.ts`](../../../src/lib/analytics/search.test.ts) (96 tests),
[`scripts/build-search-words.mjs`](../../../scripts/build-search-words.mjs) and
[`scripts/lib/search-words.mjs`](../../../scripts/lib/search-words.mjs) (the build step),
`package.json` (three scripts). **No migration**: the database rule for stored search labels is
unchanged.

## 2. How a search is judged

The rule runs on the server only: when the shop page renders a search
([`ShopView.tsx`](../../../src/views/ShopView.tsx)), and again when the events arrive
([`/api/events`](../../../src/app/api/events/route.ts)), so a tampered browser cannot store free
text either. Step by step:

1. **Tidy the text.** Accents removed (*détergent* → detergent), lower case, full-width letters
   made plain, apostrophes dropped (*kung'arisha* → kungarisha), "&" read as "and", hyphens and
   underscores read as spaces (multi-purpose → multi purpose), spaces squeezed.
2. **Only letters, digits and spaces may remain.** Anything else (`@`, `+`, `.`, `/`, brackets)
   means no label. This also matches the database check on `web_events.search_query`, which
   accepts nothing else.
3. **Every word must be known**: on the reviewed list, from the catalogue, a pack unit (ml, l,
   lt, ltr, litre, lita, kg, kilo, g, gm, gram, gramu and their plurals), or a plain English plural
   of a known word ("mops", "brushes"). A "never kept" word is refused even if a product uses it.
4. **Numbers only as pack sizes.** A number counts only if it has 1 to 4 digits, does not start
   with 0, and is written with a unit ("5lt", "750ml") or right next to one ("750 ml",
   "lita 5"). At most **two** sizes per search and at most **8 digits** in total. A Tanzanian
   mobile number has 9 digits even without its leading 0, so it can never pass as sizes.
   Decimals ("1.5l") stay unlabelled, because the database refuses a dot and the catalogue writes
   1500ML anyway.
5. **Store at most 100 characters**, ending on a whole word.

If any step fails, the label is `null`: the search is counted, its result count is kept, and the
words are gone.

## 3. Word list for native-speaker review

The full list, with comments, is [`search-words.txt`](../../../src/lib/analytics/search-words.txt).
Below it is grouped the same way. **Words I am unsure of are in bold with ⚠** and gathered again
in the table at the end of this section. To change anything: edit the text file (delete a line,
add a line, or put `!` in front to block a word), then run `npm run search-words:build`. Every
site build also does that.

**A note on what "unsure" costs.** A wrong word here is harmless for privacy: a word like
*kochi* cannot identify anyone. The only cost of a wrong or unused word is nothing at all, so
the review is mainly about **missing** everyday words and **brands that are not really sold in
Tanzania**.

### English: what people buy
soap, bar soap, liquid soap, hand soap, detergent, washing powder, soap powder, laundry
detergent, liquid detergent, washing liquid, fabric softener, fabric conditioner, stain remover,
bleach, toilet cleaner, drain cleaner, drain unblocker, tile cleaner, grout, floor cleaner, glass
cleaner, window cleaner, oven cleaner, degreaser, multipurpose cleaner, multi purpose, all purpose
cleaner, surface cleaner, disinfectant, antiseptic, antibacterial, sanitizer, sanitiser, hand
sanitizer, handwash, hand wash, body wash, shower gel, bubble bath, body lotion, lotion, cream,
petroleum jelly, body oil, hair oil, shampoo, conditioner, toothpaste, toothbrush, mouthwash,
deodorant, roll on, perfume, body spray, air freshener, room spray, insecticide, mosquito
repellent, mosquito coil, cockroach killer, rat poison, car wash, car shampoo, car wax, tyre
shine, dashboard polish, carpet shampoo, upholstery cleaner, furniture polish, shoe polish,
dishwashing liquid, dishwashing paste, dish soap, washing up liquid, dishwasher tablets, scouring
powder, scouring pad, steel wool, sponge, scrubber, scrub brush, toilet brush, broom, mop, mop
head, squeegee, bucket, dustpan, dustbin, bin bags, trash bags, garbage bags, rubber gloves,
microfiber cloth, duster, wet wipes, baby wipes, tissue, toilet paper, toilet roll, kitchen
towel, paper towel, serviette, napkin, diapers, nappies, sanitary pads, cotton wool, cotton buds,
vinegar, baking soda, caustic soda, methylated spirit

### English: jobs and places in the home
cleaning, washing, laundry, clothes, dishes, plates, pots, pans, utensils, kitchen, bathroom,
washroom, toilet, shower, bath, sink, basin, tiles, floor, surface, window, mirror, carpet, rug,
sofa, furniture, car, motorbike, bike, house, home, office, hands, hair, skin, face, teeth, baby,
kids, stains, grease, dirt, germs, smell, odour, odor, mould, mold, rust, limescale

### English: scents, colours and descriptions
lemon, lime, orange, apple, strawberry, coconut, aloe vera, lavender, rose, pine, eucalyptus,
ocean, breeze, fresh, floral, flower, vanilla, mint, citrus, tropical, **jasmine ⚠**, oud, musk,
mango, pineapple, berry, peach, cherry, bubblegum, avocado, shea butter, honey, milk, cocoa,
unscented, fragrance, scent, original, regular, classic, sensitive, gentle, mild, strong, extra,
power, ultra, max, concentrated, non alcoholic, alcohol free, natural, herbal, white, blue, pink,
green, red, yellow, purple, black, colour, color, clear, soft

### English: packs, buying and joining words
bottle, jerrycan, jerry can, drum, tub, sachet, refill, pack, packet, carton, box, bulk,
wholesale, retail, size, small, medium, large, big, family, mini, price, offer, discount, cheap,
cheapest, best, new, buy, shop, product, dozen; and, for, with, of, the, in, on, to, without

### Kiswahili: what people buy
sabuni, sabuni ya maji, sabuni ya kipande, sabuni ya unga, sabuni ya kufulia, sabuni ya vyombo,
sabuni ya mikono, sabuni ya kuogea, sabuni ya magari, vipande, poda, dawa ya choo, dawa ya mbu,
dawa ya mende, dawa ya wadudu, dawa ya panya, dawa ya mchwa, dawa ya kunguni, dawa ya meno, dawa
ya madoa, dawa ya kusafishia, dawa ya kuua vijidudu, kisafishaji, visafishaji, **kilainishi ⚠**,
**vilainishi ⚠**, kilainisha, vilainisha, jeli ya kuoga, losheni, mafuta ya mwili, mafuta ya
nywele, **krimu ⚠**, **shampuu ⚠**, manukato, marashi, **pafyumu ⚠**, udi, **uturi ⚠**,
**kiondoa harufu ⚠**, fagio, ufagio, **mopu ⚠**, **deki ⚠**, ndoo, sponji, dodoki, brashi,
mswaki, taulo, kitambaa, vitambaa, glavu, mfuko, mifuko ya taka, karatasi ya chooni, tishu,
**pedi ⚠**, **pampasi ⚠**, **nepi ⚠**, siki, **magadi ⚠**

### Kiswahili: pests
mbu, mende, wadudu, panya, mchwa, kunguni, siafu, sisimizi, nzi, **viroboto ⚠**

### Kiswahili: jobs and places in the home
kufua, kufulia, kuosha, kuoshea, kunawa, kunawia, kuoga, kuogea, kusafisha, kusafishia,
**kudeki ⚠**, kupiga deki, **kung'arisha ⚠**, kuua, kuondoa, kuzuia, nguo, vyombo, mikono, mkono,
mwili, nywele, ngozi, uso, meno, choo, chooni, bafu, bafuni, jiko, jikoni, sakafu, vigae, kigae,
dirisha, madirisha, kioo, vioo, zulia, mazulia, **kochi ⚠**, gari, magari, pikipiki, nyumba,
nyumbani, ofisi, usafi, safi, uchafu, madoa, doa, harufu, vijidudu, bakteria, kujitunza, usafi
wa nyumba, usafi wa magari

### Kiswahili: scents, colours and descriptions
ndimu, limau, chungwa, machungwa, nanasi, nazi, parachichi, **tufaha ⚠**, embe, waridi,
**lavenda ⚠**, **mnanaa ⚠**, asali, maziwa, harufu nzuri, nyeupe, **weupe ⚠**, bluu, rangi,
kubwa, ndogo, **kati ⚠**, mpya, bora, laini, kali, asili, bila harufu

### Kiswahili: packs, buying and joining words
chupa, **dumu ⚠**, galoni, pakiti, kopo, boksi, lita, kilo, gramu, bei, punguzo, ofa, jumla,
rejareja, bidhaa, nunua, duka; na, ya, za, wa, la, kwa, cha, vya, kwa ajili ya, yenye, zenye,
lenye, wenye

### Brands shoppers in Tanzania search for that this shop may not sell
omo, **ariel ⚠**, persil, sunlight, **toss ⚠**, **foma ⚠**, jik, harpic, domestos, dettol,
savlon, vim, morning fresh, lifebuoy, lux, protex, imperial leather, **geisha ⚠**,
**ushindi ⚠**, **jamaa ⚠**, **kiboko ⚠**, glade, air wick, ambi pur, doom, baygon, raid,
mortein, vaseline, nivea, colgate, **whitedent ⚠**, close up, sensodyne, **movit ⚠**,
**johnsons ⚠**, pampers, molfix, huggies, always, kotex, downy, comfort, **sta soft ⚠**, mr
muscle, **cif ⚠**, kiwi

These matter most for S17: a search for a brand the shop does not stock is exactly an
"idea to stock".

### Common spellings and English-Kiswahili mixes
detergant, detegent, sabun, **saboni ⚠**, **deterjenti ⚠**, **sanitaiza ⚠**, freshner,
airfreshener, airfreshner, softner, lavander, lavendar, alovera, aloevera, deodrant, dishwash,
closeup, airwick, ambipur, shampo, toiletpaper, handwashing, **blichi ⚠**, **jiki ⚠**

Mixes need no extra lines because each word is judged on its own: *sabuni ya liquid*,
*handwash ya mikono*, *dishwashing ya vyombo*, *bleach ya nguo* are all labelled (tested).

### Never kept (given names that are also ordinary words)
amani, baraka, neema, zawadi, imani, upendo, furaha, rehema, tumaini, faraja, subira, salama,
bahati, grace, faith, hope, joy, mercy, blessing, precious, gift. These stay unlabelled even if a
future product is named after one (tested). Please add any common name I have missed.

### Words I am unsure of

| Word | Why I am unsure | Suggested action |
|---|---|---|
| kilainishi, vilainishi | Spelling of "softener"; the site's own copy says *vilainisha nguo* (also listed) | Keep whichever is said |
| krimu, shampuu, pafyumu, mopu, lavenda, deterjenti, sanitaiza, blichi | Loanword spellings; shoppers may spell them several ways | Add the spellings people really type |
| uturi, kiondoa harufu, mnanaa, tufaha, weupe, kati | Meaning or everyday use in a shop context | Confirm or delete |
| deki, kudeki | "Mop" / "to mop" as in *piga deki* | Confirm |
| pedi, pampasi, nepi | Everyday words for pads and diapers | Confirm, add others |
| magadi | Washing soda vs baking soda | Confirm |
| viroboto, kochi, dumu | Meaning (fleas, sofa, jerrycan) | Confirm |
| kung'arisha | "To make shine"; stored as *kungarisha* | Confirm |
| saboni, jiki | Common misspelling of *sabuni*; *jiki* used for any bleach | Confirm |
| toss, foma, geisha, ushindi, jamaa, kiboko, movit, cif, whitedent, sta soft | Not sure these brands are sold, or spelt this way, in Tanzania | Delete any that are not |
| ariel, jasmine | Brand or scent, **but also given names** | Keep (a lone first name identifies no one) or block with `!` |
| johnsons | Brand *Johnson's*; "johnson" alone is a surname and stays unlabelled | Keep or delete |

Also worth knowing: some **catalogue** words double as given names: **rose** (a scent),
**krystal** and **simba** (brands the shop sells). They are public product words and are kept;
a lone first name with nothing else is not identifying, and any search that adds a surname or
number stays unlabelled. Block one with `!` if the Owner prefers.

## 4. How catalogue words are added

`scripts/build-search-words.mjs` reads the reviewed list and the product catalogue
(`src/lib/catalogue/generated/catalogue.json`, the Product Master snapshot) and writes one small
file, `src/lib/analytics/generated/search-words.json`. It contains three letters-only lists:
`reviewed` (520 words), `catalogue` (46 words not already reviewed) and `never` (21).

- **What is taken from the catalogue:** brand names, also written as one word (*chapchap*,
  *greezoff*, *soapysoaker*, *zerostain*), category names, product family names and variants
  (these carry the scents: *Enchanted Rose*, *Ocean Bliss*, *Limette*) and pack types (bottle,
  drum, jerrycan, tub). Pack sizes need no list: the size rule covers every catalogue size.
- **What is deliberately left out:** product descriptions (they are sentences, not shop words),
  SKUs, prices, and anything with a digit.
- **When it runs:** automatically before every `npm run build` (the `prebuild` script) and after
  every `npm run catalogue:build`. So a new product in the Product Master is covered at the next
  build with **no edit to the reviewed list**. A test proves it: a made-up brand "Kingo Shine" and
  product "Marula Glow Body Butter" produce *kingo*, *kingoshine*, *marula* and *glow*.
- **Kept honest:** the file is committed, and a unit test fails if it no longer matches the list
  and catalogue (`npm run search-words:check` does the same from the command line). The script
  refuses a list line holding anything but letters, so a number or an email can never be added
  by mistake.
- **Current catalogue-only words:** acidic, aqua, blast, bliss, bubbles, burst, care, chap,
  chapchap, colors, drainex, dream, enchanted, fantasy, flax, flow, greez, greezoff,
  housekeeping, krystal, limette, lumira, multix, off, oxy, ozone, paradise, personal, quack,
  romantic, satixa, simba, soaker, soapy, soapysoaker, softi, splash, surfex, tashu, vehicle,
  vexa, win, wow, zaptic, zero, zerostain.

**One limit to know.** "At build" means the catalogue snapshot in the code. A product created
later **only** through the Google Sheet or the admin, and never added to the Product Master, is
covered once `catalogue.json` is next rebuilt. Until then its search is counted as unlabelled,
never stored as text, so the limit costs insight, not privacy. Most of its words (brand, scent,
product type) will usually be known already.

## 5. Privacy tests

All in [`search.test.ts`](../../../src/lib/analytics/search.test.ts). Every case below returns
`null` (counted, nothing stored):

| Kind | Cases tested |
|---|---|
| Names | Juma; Asha Mushi; John Mwakyusa; Mama Neema; Baraka Joseph; Halima; Mr Juma; Neema |
| Phone numbers, local | 0712345678; 0712 345 678; 0712-345-678; 0712 345678; 0712.345.678; (0712) 345 678; 0754 123 456; 0688-123-456; 0622123456 |
| Phone numbers, international | +255712345678; +255 712 345 678; +255-712-345-678; +255 (0) 712 345 678; +255 0712 345 678; 255712345678; 255 712 345 678; 255-712-345-678; 00255712345678; +255 22 212 3456 (landline) |
| Phone numbers, no prefix | 712345678; 712 345 678; 712-345-678 |
| Emails | juma@gmail.com; asha.mushi@yahoo.com; soap+name@example.test; sabuni juma@gmail.com; info@jojousafi.co.tz |
| Mixed | juma 0712345678; soap 0712345678; sabuni 0712 345 678; 0712345678 handwash; handwash for Asha; dawa ya mbu kwa Juma; sabuni 255 712 345 678; lita 5 0712 345 678; order JU-00012; TSh 50000; soap 50000; https://wa.me/255712345678; delivery Sinza |
| Phone hidden as "sizes" | 712 ml 345 ml 678 ml; 712ml 345ml 678ml; 7123ml 45678ml; 0712ml; 1234ml 5678ml 9ml; 712 345; 5; soap 5; 12345ml |
| Never-kept names | each of the 21, alone, after *sabuni*, and with a plural "s" |
| Test-script nonsense | zzzzzz; ap06nothingmatches; qa02-no-such-product-xyz; NO-MATCH-FIXTURE |

And the existing route test still proves that a forged event carrying
"Asha +255 789 123 456" is stored with no label.

**Variants that behave (tested):** HANDWASH → handwash; "  Sabuni   YA⇥maji " → sabuni ya
maji; Détergent → detergent; sabúni ya máji → sabuni ya maji; full-width Ｓａｂｕｎｉ → sabuni;
multi-purpose → multi purpose; car–wash → car wash; kung'arisha and Kung’arisha → kungarisha;
Johnson's → johnsons; Tile & Grout cleaner → tile and grout cleaner; Mops, brushes, sponges;
sizes 5LT, 5 lt, 750ML, 750 ml, lita 5, 20 litres, 1kg, 500 g, 1500ml, "handwash 500ml 5lt";
1.5l and "1,5 lita" stay unlabelled. Every label produced fits the database check
(`^[a-z0-9 ]+$`, 1 to 100 characters).

**Listed terms are labelled:** not a sample but **every one** of the 528 list lines, as written
and in capitals; every one of the 201 products' full shelf names (brand + name + scent + size);
all 22 brands, their slugs and one-word forms; all 5 categories and their names in both
languages.

## 6. Before and after on the local data

**Read-only probe of the local database** (the same query as
[data-probe.sql](../../design/analytics/data-probe.sql) §25, run in a read-only session):

| | Searches | Labelled | Unlabelled | Found nothing | Found nothing and unlabelled |
|---|---|---|---|---|---|
| Local `web_events`, as stored | 157 | 78 (50%) | 79 (50%) | 86 | 79 |

**What can and cannot be re-scored.** By design, the 79 unlabelled searches kept **no text**
(and page paths hold no `?q=`: 0 rows), so nobody can say what was typed. That is the privacy
rule working. All 79 found nothing, were split evenly between English (40) and Kiswahili (39)
pages, and fell on 19 Dec between 06:49 and 13:56 EAT. That pattern fits the automated audits
(UI-20 and the audits copied from it) that load `/shop?q=ap06nothingmatches` at two widths in both
languages. Other scripts type `zzzzzz`, `qa02-no-such-product-xyz` and `NO-MATCH-FIXTURE`. **All
of these stay unlabelled under the new rule too**, as they should.

The 78 labelled searches can be re-scored, because their words were kept:

| Stored local searches (157) | Old rule | New rule |
|---|---|---|
| handwash ×53, sabuni ×4, lemon ×4, laundry ×4, tile ×4, soap ×2, mop vinegar ×2 (73) | labelled | labelled |
| quack ×5 | **unlabelled** (not on the old list) | labelled (shop brand) |
| 79 with no text kept | cannot be re-scored | cannot be re-scored |
| **Share labelled** | **73 of 157 (46%)** | **78 of 157 (50%)** |

The stored "quack" rows were probably written by a database test that inserts events directly;
the old rule itself would have dropped "quack". Either way, under the new rule the same events
come out at 78 of 157. **The other 79 cannot rise, and should not:** they are test nonsense.

Because the local data is test traffic, the fairer comparison is **realistic searches**: the
shop's own names, the reviewed words, and the searches the QA scripts type into the shop.

| Searches | Old rule labelled | New rule labelled |
|---|---|---|
| The 201 product names exactly as on the shelf (brand + name + size) | **0 of 201** | **201 of 201** |
| The same 201 names without the size | 0 of 201 | 201 of 201 |
| The 22 shop brands (Quack, Ozone, Multix, Chap Chap…) | 0 of 22 | 22 of 22 |
| The 12 catalogue pack sizes (5LT, 20LT, 1LT and 1500ML failed) | 8 of 12 | 12 of 12 |
| The 528 lines of the reviewed list | 111 of 528 | 528 of 528 |
| The plan's examples: mop, broom, insecticide, *dawa ya mbu*, *sabuni ya kipande*, Jik, Omo | 1 of 7 (mop) | 7 of 7 |
| QA-script shop searches with real words: soapy, sabuni, soap, ozone, lemon, dawa ya choo, DeTeRgEnT, quack | 5 of 8 | 8 of 8 |
| QA-script nonsense: ap06nothingmatches, zzzzzz, qa02-no-such-product-xyz, NO-MATCH-FIXTURE | 0 of 4 | 0 of 4 (correct) |

The old-rule column was measured by running the previous `search.ts` straight from git
history; the new-rule column is asserted by the unit tests.

## 7. Checks run

Branch started from the latest main (`setup/granular-workspace-2026-12-09`, a clean fast-forward,
no conflicts).

| Check | Result |
|---|---|
| `npm run test` (unit tests) | **151 files, 1,660 tests passed**, including 96 new search tests, the tracker tests and the events-route tests |
| `npm run typecheck` | Passed |
| `npm run i18n:check` | Passed: 2,457 keys, English and Kiswahili in sync |
| `npm run lint` | 0 errors; the same 12 older warnings as before, none in these files |
| `npm run search-words:check` | Current: 520 reviewed words, 46 from the catalogue, 21 never kept |
| `npm run build` | Passed: the word list was rebuilt first by `prebuild`, all 227 pages generated, shared browser code unchanged at 103 kB (the rule runs on the server only) |
| Local database | Read-only queries only (`default_transaction_read_only=on`). Nothing written |

No migration, no live database, no push, no deployment.

## 8. Open points for the Owner

1. **Native-speaker review** of the list (the plan's dependency for S0d). Please look first at the
   ⚠ words in section 3, then add the everyday words and spellings shoppers really type, and
   delete brands that are not sold in Tanzania. Edit
   [`search-words.txt`](../../../src/lib/analytics/search-words.txt) directly; a developer runs
   `npm run search-words:build` and the tests.
2. **Given names.** Decide whether *ariel*, *jasmine*, *rose*, *krystal* and *simba* stay (brand
   or scent words) or are blocked with `!`. Add any common name to the never-kept list.
3. **Old rows stay as they are.** Searches stored before this release keep their old label or
   `null`; nothing is rewritten. Comparisons across the release date should say so.
4. **Next slice, S17** (Search misses trend, "Ideas to stock") can start. Its review check
   still applies: the unlabelled share must always be shown next to the list.
