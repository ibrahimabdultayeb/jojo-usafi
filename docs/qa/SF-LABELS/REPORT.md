# SF-LABELS: Title Case labels across the storefront

Owner audit items **6** (product page "Price & size" / "Delivery & payment", and labels everywhere) and **11** (category titles in the navigation menu).

## Rule used

Capitalise the first letter of **every word** in a label, English and Kiswahili. Same rule as `src/lib/admin/page-title.ts`, in `src/lib/i18n/label-case.ts` (`labelCase`). It only changes a lowercase letter at the start of a word, so acronyms, units, identifiers and brand casing stay as they were (5L, TSh, EcoPlus, WhatsApp, M-Pesa). Two small additions: a word after "(" also counts as a word start, and "Dar es Salaam" keeps its proper-noun spelling. No CSS `text-transform` was used and the uppercase eyebrow labels were not touched.

## What changed

Full before and after lists (EN and SW), one row per label: `changes-dictionaries.tsv` in this folder (about 340 rows). Highlights:

| Where | Before (EN) | After (EN) | Before (SW) | After (SW) |
| --- | --- | --- | --- | --- |
| Product page | Price & size | Price & Size | Bei na ukubwa | Bei Na Ukubwa |
| Product page | Delivery & payment | Delivery & Payment | Usafirishaji na malipo | Usafirishaji Na Malipo |
| Product page sections | Key benefits / How to use / Safety & storage / Goes well with | Key Benefits / How To Use / Safety & Storage / Goes Well With | Faida kuu / Jinsi ya kutumia / Usalama na uhifadhi / Huenda pamoja na | Faida Kuu / Jinsi Ya Kutumia / Usalama Na Uhifadhi / Huenda Pamoja Na |
| Menu, filters, breadcrumbs, footer (category names) | Laundry care / Personal care / Vehicle care | Laundry Care / Personal Care / Vehicle Care | Usafi wa nyumba / Usafi wa magari | Usafi Wa Nyumba / Usafi Wa Magari |
| Header and menu | Shop by category | Shop By Category | Nunua kwa aina | Nunua Kwa Aina |
| Homepage titles | Best sellers, How ordering works., Brands we stock. | Best Sellers, How Ordering Works., Brands We Stock. | Zinazouzwa zaidi, Jinsi ya kuagiza., Chapa tunazouza. | Zinazouzwa Zaidi, Jinsi Ya Kuagiza., Chapa Tunazouza. |
| Cart and checkout | Your cart, Order summary, Full name, Phone number, Place order | Your Cart, Order Summary, Full Name, Phone Number, Place Order | Kikapu chako, Muhtasari wa agizo, Jina kamili, Namba ya simu, Weka agizo | Kikapu Chako, Muhtasari Wa Agizo, Jina Kamili, Namba Ya Simu, Weka Agizo |
| Tracking | What the stages mean, Out for delivery | What The Stages Mean, Out For Delivery | Maana ya kila hatua | Maana Ya Kila Hatua |
| Badge | (Best Seller already) | Best Seller | Inayouzwa zaidi | Inayouzwa Zaidi |
| Page titles | Shop all products, Track your order, Contact us | Shop All Products, Track Your Order, Contact Us | Fuatilia agizo lako | Fuatilia Agizo Lako |

Files changed: `src/lib/i18n/dictionaries/en.ts` and `sw.ts`, `src/components/home/showroom-copy.ts`, `src/lib/catalogue/category-labels.ts` (feeds the menu, filters, breadcrumbs, footer and tiles), `src/lib/catalogue/labels.ts` (badges). There were no hard-coded storefront labels in `src/views`, non-admin `src/components` or `src/app` that needed changing (the scan below found none). Only string values changed; no layout code.

Guard test: `src/lib/i18n/label-case.test.ts` with the key list in `src/lib/i18n/title-case-keys.json` (about 290 keys, EN and SW), plus category and badge labels. It caught 4 quoted keys the bulk edit had missed and "Skip to content", which are now fixed.

## Left in sentence case on purpose

- Sentences and body copy, descriptions, hints, placeholders, helper text, error and status messages, toasts, legal text (for example `shop.emptyBody`, `checkout.phoneHelp`, error messages).
- Hero headline ("Everyday cleaning, made easy." and the Swahili one): a full sentence, not a label.
- Category card captions on the homepage ("Wash, soften, hang, done." etc.) and the result counts ("95 products"): descriptions and status text.
- Eyebrow labels (small uppercase lines such as "Where we deliver"): shown in capitals by CSS already.
- Dynamic titles with a variable inside ("Delivering across {area}.", "{count} products").
- Product names and database content.
- Skipped on request: the "Three moments from an order" section and the ordering sentence ("No account or card details needed…").

## Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS (after `npm install` restored `gsap`, `ogl`, `csv-parse` in this copy) |
| `npx eslint src --quiet` | PASS (no output) |
| `npm run i18n:check` | PASS (858 keys, EN and SW in sync) |
| `npm test --silent` | PASS, 100 files, 1019 tests (updated 2 asserts in `category-labels.test.ts`) |
| `npm run build` | PASS |

## First check and recheck

First check: the rendered pages were scanned (`scan-pass1.tsv`): 16 pages (home, shop, a category, a product, cart, checkout, tracking, contact, in EN and `/sw`), looking at headings, buttons, links, labels, legends, summaries, table headers and options. Found 2 labels still lower case: "Skip to content" (EN and SW) and the "How ordering works" link. Fixed.

Recheck after rebuild (`scan-pass2.tsv`): every remaining candidate is one of the intentional sentences above, or text inside the section being deleted by another worker. A positive check of the rendered HTML (`positive-checks.tsv`) found all expected Title Case labels on the product page, category pages, home and checkout in EN and SW.

| Item | First check | Recheck |
| --- | --- | --- |
| 6. Product page "Price & Size", "Delivery & Payment", labels everywhere | PASS (other labels fixed in the same pass) | PASS |
| 11. Category titles in the navigation menu | PASS in `category-labels.ts` and its tests | PASS |

## Not done / caveats

- **Screenshots (390 and 1440, before and after) were not produced.** I could not capture size-limited JPEGs here, so the evidence is the rendered-page scans in this folder. Please look at the menu once by eye.
- The side menu opens in the browser, so its category names are not in the plain page source. They come from the same `category-labels.ts` as the footer and filters, which is covered by the unit test and the footer links in the scan. Two "Shop By Category" lines in `positive-checks.tsv` show FAIL for that reason, not because of casing.
- Swahili connectives ("na", "ya", "wa", "kwa") are now capitalised too, as the rule says "every word". If the Owner prefers lower-case connectives in Kiswahili, that is a one-line change to `labelCase`.
