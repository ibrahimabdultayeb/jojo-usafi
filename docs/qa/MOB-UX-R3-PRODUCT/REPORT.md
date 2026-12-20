# Mobile Product UX · Round 3

The fixes use the integrated local setup branch at `5910f3cd` as the pre-change reference. Implementation is `b99837a2`. All measurements below use production builds and Chromium 153.0.8010.12 with local Supabase at `http://127.0.0.1:54321`. The proof banner remained visible on arrival. The language prompt was dismissed before measurement. Mobile runs used touch emulation at DPR 1.

## 1. Brand and card clearance — Pass

On `/shop?brand=multix`, the old label extended 33 px past the controls at all five widths. Its box intersected the first title at nine sampled scroll positions per width in EN. ShopControls now keeps the removable chip in a row above the tabs. Multiple brands can scroll horizontally. No scroll handler, duplicated floating label or change to product cards is needed.

Scrolled in 4 px steps from just before the title reached the sticky edge through more than a full card row. Checked the label against the sticky bounds and the exposed parts of the first card's title, price and plus. Across 1,322 positions including the reduced-motion repeats, zero label pixels extended beyond the controls. The chip and plus each measured 44 px high. Cards still scroll behind the sticky controls.

|Touch size|Brand evidence|Positions per language|Label row bottom / sticky bottom|First title top in evidence|
|---|---|---:|---:|---:|
|360×640|[EN](360-en-brand.jpg) · [SW](360-sw-brand.jpg)|90|113 / 166|173.8|
|390×844|[EN](390-en-brand.jpg) · [SW](390-sw-brand.jpg)|94|113 / 166|173.5|
|412×915|[EN](412-en-brand.jpg) · [SW](412-sw-brand.jpg)|97|113 / 166|174.1|
|844×390|[EN](844-en-brand.jpg) · [SW](844-sw-brand.jpg)|148|119 / 172|223.6|
|768×1024|[EN](768-en-brand.jpg) · [SW](768-sw-brand.jpg)|138|119 / 172|179.7|

## 2. Product first view — Pass

Multix Blue Fresh 5LT and 750ML retained their TSh 41,200 and TSh 9,800 prices. Coordinates are CSS pixels from the viewport top to the lower edge of the last option. The additional SW cases cover the long Ozone title, Chap Chap with a sold-out label, and three Zaptic sizes. No page overflowed horizontally.

|Touch size|Multix EN / SW|Lowest option EN / SW|First action starts|SW stress cases and lowest edge|
|---|---|---:|---|---|
|360×640|[EN](360-en-pdp.jpg) · [SW](360-sw-pdp.jpg)|556.2 / 536.2|Sticky 575|[Ozone](360-sw-ozone.jpg) · [Chap Chap](360-sw-lime.jpg) · [Zaptic](360-sw-zaptic.jpg) · 560.2|
|390×844|[EN](390-en-pdp.jpg) · [SW](390-sw-pdp.jpg)|730.3 / 730.3|Sticky 779|[Ozone](390-sw-ozone.jpg) · [Chap Chap](390-sw-lime.jpg) · [Zaptic](390-sw-zaptic.jpg) · 730.3|
|412×915|[EN](412-en-pdp.jpg) · [SW](412-sw-pdp.jpg)|725.4 / 725.4|Inline 745.4|[Ozone](412-sw-ozone.jpg) · [Chap Chap](412-sw-lime.jpg) · [Zaptic](412-sw-zaptic.jpg) · 753|
|844×390|[EN](844-en-pdp.jpg) · [SW](844-sw-pdp.jpg)|293.2 / 293.2|Sticky 325|[Ozone](844-sw-ozone.jpg) · [Chap Chap](844-sw-lime.jpg) · [Zaptic](844-sw-zaptic.jpg) · 293.2|
|768×1024|[EN](768-en-pdp.jpg) · [SW](768-sw-pdp.jpg)|703 / 703|Inline 723|[Ozone](768-sw-ozone.jpg) · [Chap Chap](768-sw-lime.jpg) · [Zaptic](768-sw-zaptic.jpg) · 727|

- **844×390** uses the category back link above the photo and a compact summary to its right. Both priced options moved from y=703 to 293.2, leaving 31.8 px before the sticky bar. The options are 48 px high. At scroll y=46 the inline row still ended at 315.2 and sticky Add remained. At y=48 the row ended at 313.2 and took over. [EN inline](844-en-inline.jpg) · [SW inline](844-sw-inline.jpg)
- **360×640** retains the entire image. Reducing padding expanded the image space from 54 to 98 px. In original-resolution PNGs the blue body of the pack spanned 39 rows before and 72 after, using blue minus red >55 and blue minus green >15 in the centre of the photo.
- **390×844** previously showed 29 px of a second action. The existing slot now hides that row while sticky Add is active, including the disabled sold-out button. Its layout box remains measurable by the existing observer. An already focused quantity control is exempt to preserve keyboard editing.

## 3. Bottom bar handoff — Pass

The shared contract and PdpAddBar are unchanged. Four instant scrolls per run alternated between y=1350 and the centred inline row. For 430 ms after each scroll, requestAnimationFrame sampled rendered rectangles, opacity and visibility. **0 of 1,248 frames** showed both dock and sticky Add. None showed sticky Add alongside the inline row. Each eligible bar appeared independently on portrait phones. Landscape uses sticky Add without a dock and the 768 px tablet uses inline controls.

|Touch size|Frames EN / SW|Two bars|
|---|---:|---:|
|360×640|106 / 102|0|
|390×844|105 / 105|0|
|412×915|105 / 105|0|
|844×390|105 / 106|0|
|768×1024|105 / 106|0|
|390×844 reduced motion|99 / 99|0|

Reduced-motion evidence covers [EN Brand](390-en-rm-brand.jpg), [SW Brand](390-sw-rm-brand.jpg), [EN PDP](390-en-rm-pdp.jpg) and [SW PDP](390-sw-rm-pdp.jpg).

## Laptop comparisons

Built the clean baseline before editing. Ran the supplied script unchanged with separate local servers for the baseline and candidate.

```text
node docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 5910f3cd 3003 3097 .r3p/base
```

**Pass after repeat controls.** All 18 requested English comparisons had zero reproducible stable pixel differences. The initial run flagged Home motion and one Shop transitions-off capture. [Raw counts and repeat controls](parity.json) include two extra Swahili cases. Each row below reports original-resolution RGB pixels changed in full page / initial viewport / settled viewport / transitions off order.

|EN surface|1280×800|1440×900|1920×1080|
|---|---|---|---|
|Home|1404 / 1254 / 919 / 1378|414 / 342 / 553 / 669|1663 / 804 / 671 / 1679|
|Shop|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 5043654|
|PDP|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 0|
|Drawer|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 0|
|Checkout|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 0|
|Contact|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 0|

- Home full-page repeat counts on baseline / candidate were 2166 / 2246, 2098 / 2091 and 2869 / 2930. The original stable counts were 0, 0 and 1. The 1920 targeted rerun yielded zero stable pixels. With CSS animations and transitions disabled, all four Home cases matched on full page and settled viewport. The 1920 initial viewport had 22 pixels differing, also present in the baseline repeat.
- Shop at 1920 matched in full and viewport captures on every run. Disabling transitions produced a variable grid difference, including 4,682,961 pixels on a targeted rerun. An additional control repeated that capture after 1.2 seconds. Of 2,846,951 differing pixels, zero were stable against the builds' own repeats of 4,570,159 and 4,357,460 pixels. The later cross-build comparison matched exactly. Comparing two instances of the unchanged baseline alone also produced 1,187,520 differing pixels with transitions off, zero stable and zero late.
- At 1440 SW the Home full-page count was 1,415 with zero stable differences. Shop matched throughout.

## Checks and limitations

All five passed. TypeScript and quiet ESLint reported no errors, i18n verified 906 keys, 1,043 tests passed across 106 files, and the production build completed with existing warnings. All 41 JPGs are below 150 KB, largest 79,307 bytes. Touch tests also removed the sticky brand filter in all ten size and language combinations and verified the unfiltered Shop route.

These are browser measurements, not a new independent score or physical-device tests. The two card files, shared bottom-bar code and laptop styles were left unchanged. No deployment, push or database reset.
