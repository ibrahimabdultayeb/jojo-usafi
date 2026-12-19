# Product details draft (benefits, directions, safety)

`product-details.csv` has draft English and Kiswahili text for all **95 public products**. Nothing has been loaded into any database; the Lead reloads with the existing loaders.

Columns: `sku, benefits_en, benefits_sw, directions_en, directions_sw, safety_en, safety_sw, source, claims_used`. Benefits are short phrases separated by ` | ` (at most 5), with the label's headline claims first and printed claims shown in “quotes”.

**Label claims included per Owner decision 19 Dec 2026; claims quoted from each product's own label.**

## Where the wording comes from

- **Benefits**: the claims printed on that product's own label image (`public/products/*.webp`), quoted as printed, plus a few plain facts (product type, "choice of scents"). `claims_used` lists exactly which printed claims were used.
- **Every one of the 95 label images was opened** for this version. Claims were **not** carried from one product to another. Examples of why that matters:
  - Satixa gel (`EP19-A02`, `EP19-A07`) prints "Kills 99.9% of Germs without water", but Satixa Original Liquid (`EP19-B02`) prints "Kills 99.99% of harmful germs", "15 seconds fast acting" and "Moisturizes". Each has its own text.
  - Tashu 5L labels print "200 loads"; the 1.5 Litre labels print "More than 60 loads".
  - Soapy Soaker 5L prints "Cleans softens and freshens"; the 1 Litre bottle prints "Bring Every Fibre Back To Life".
  - Ozone White Breeze also prints "Safe on all colours"; the other Ozone scents do not.
  - Each Bubbles scent has its own slogan.
- **Directions and safety** are unchanged from the earlier draft: general, conservative wording (apply, scrub, rinse; keep out of reach of children; avoid eyes; do not mix with other cleaners; store cool and dry). The labels print almost no directions or warnings, so no printed wording replaced them. The exceptions already used: Satixa gel ("For external use only. Avoid contact with eyes"), Zero Stain (gloves symbol), Surfex ("No rinse required").
- No dilution ratios, concentrations or ingredients were added.

## What was NOT copied

- Pack promotions such as "600ML +150ML FREE", "200ML +50ML FREE" and "75ML +25ML FREE". These are offers, not product claims, and may be out of date.
- The `NEW & IMPROVED FORMULA` badge and the "Scan me" QR code.
- Marketing paragraphs on the Lumira label beyond its five bullet points and headline (only four printed phrases are used).

## What the Owner should check

1. **Quoted claims** are exact English text from the label. The Kiswahili next to each is a team translation, not a native-speaker sign-off. Please have someone fluent read it, especially the claim translations.
2. **Small print**: on the 750ML Win and Oxy bottles the bottom line is cut off by the bottle edge. The wording used ("Gentle on Clothes") is taken from the larger 5L label of the same product and is partly visible on the bottle. Please confirm.
3. **Sources**: all 95 rows are now `label`. Directions and safety are still category-standard guidance. Please confirm them with the supplier, especially for drain cleaner, degreaser, bleach and fabric softener.
4. **Responsibility for claims**: per your decision these are shown as printed. They remain the supplier's claims, so keep the wording in quotes.

## Also

`scripts/build-product-details.mjs` regenerates both `product-details.csv` and `descriptions-final.csv` from the per-line claims written in the script. The older "Also in this change" items (track-order wording, Swahili category subtitles) are unchanged.
