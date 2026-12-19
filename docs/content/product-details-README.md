# Product details draft (benefits, directions, safety)

`product-details.csv` has draft English and Kiswahili text for all **95 public products**. It is for the Owner to check before anything is loaded. Nothing has been loaded into any database.

Columns: `sku, benefits_en, benefits_sw, directions_en, directions_sw, safety_en, safety_sw, source`. Benefits are short phrases separated by ` | ` (at most 4).

## Where the wording comes from

- **source = label** (93 products): the benefits come from what is printed on the product's label image (`public/products/*.webp`). Where a label makes a cleaning claim, the text says "Label says: ..." so it is clearly a quote. Directions and safety are general, conservative household-chemical guidance.
- **source = category-standard** (2 products: `EP20` Zaptic Antiseptic, `EP19-B02` Satixa Original Liquid 5L): the label gave no usable detail, so the text is generic. Zaptic directions say to follow the pack.
- **I opened one label image per product line** (the 5L pack of each of the 20 lines), not all 95. Other sizes and scents of the same line reuse that line's wording. Please check the other sizes (750ML, 500ML, 1500ML, 1LT, 800ML, 250ML, 100ML) and scents carry the same label text.

## Deliberately left out

Several labels print germ-killing, antibacterial, skin or "trusted by doctors" claims (Flax, Quack, Win, Oxy, Surfex, Softi, Satixa, Zaptic, Bubbles, Tashu). **None of these were copied** unless it is a plain cleaning or use statement. If you want any of them shown, the Owner must confirm the claim is true and permitted in Tanzania first.

Also left out: dilution ratios, concentrations, ingredients and "number of loads" claims. The directions say "follow the dosing printed on the pack" instead.

## What the Owner should check

1. **Directions are general.** They say things like "apply, scrub, rinse". Check them against the real bottle or the supplier's data sheet, especially for drain cleaner (Drainex), degreaser, bleach and fabric softener.
2. **Safety text** is standard household-chemical advice (keep away from children, avoid eyes, do not mix, store cool and dry). Bleach, toilet cleaner, drain cleaner, tile cleaner and degreaser also say "never mix with other cleaners / bleach, wear gloves". Confirm with the supplier.
3. **Zaptic Antiseptic** has the least information. Ask the supplier for what it is used for and how.
4. **Kiswahili** is a draft by the team, not a native-speaker sign-off. Please have someone fluent read it.
5. **Hand sanitizer (Satixa)** safety text quotes the label ("for external use only; avoid contact with eyes"). The "keep away from heat and flames" line is standard advice for sanitizers, not on the label.

## Also in this change

- Track-order stages (EN and SW) rewritten. Stage 3 now reads "Liko njiani kuletwa kwako ndani ya muda uliopangwa." Stage 4 now describes what happened ("Your order has arrived and payment is complete.") instead of telling the customer to pay.
- Category subtitles and brand taglines on Swahili pages now show in Kiswahili (`src/lib/catalogue/category-labels.ts`). Product names stay in English by policy.

`scripts/build-product-details.mjs` regenerates the CSV from the wording in the script.
