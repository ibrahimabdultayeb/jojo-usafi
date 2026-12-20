# Laptop parity after Round 1

**Pass for the tested sizes.** No differences outside the animated Home hero. All 16 non-Home cases matched pixel for pixel in the final full-page, transition-disabled and viewport comparisons.

## Reproduction and cause

I merged the local setup branch at b12d1bc9. It includes the live 2d2186a and contains only admin source changes beyond that release. The comparison target was the approved 2abeebc638d2491942fa873193eef97bcb99c7b7. Both Next production builds used the same dependencies and local Supabase at 127.0.0.1:54321. No database reset, order submission, push or deployment.

The normal desktop declarations matched. The difference arose when Chromium resized to take a full-page screenshot. In an instrumented 1280×800 Shop run the first viewport shot started no new motion. Each full-page shot fired a resize, four border-color transitions, box-shadow, gs-swap and cart-count-pop on the candidate. The baseline logged only resize. Checkout replayed the two animations as well. Both pages otherwise had the same initial animation names as the approved build.

I removed individual CSS rules in a disposable browser session. Removing the mobile badge rule eliminated cart-count-pop replay. Removing product-tile overrides eliminated all five card transitions. I then varied the minimum CSS width. At 1 px the problem remained. At 2, 3 and 5 px only the resize remained. This isolates a transient one-pixel layout during capture. These findings do not establish that a shopper with a steady laptop viewport saw those full-page differences in production.

## Fixes

|Affected area|Cause and change|
|---|---|
|Shop, related products and drawer backdrop|[mobile-card.css line 8](../../../src/components/product/mobile-card.css#L8) keeps the phone surface override out of the 1 px resize. Otherwise the restored desktop card transitions its border and shadow from the phone values. The existing desktop hover transition stays intact.|
|Shop sort|[shop.css line 21](../../../src/components/shop/shop.css#L21) protects the display:none rule. The disappearing sort wrapper restarted the 160 ms gs-swap opacity fade on Best Sellers First.|
|Checkout|[CheckoutView.tsx line 258](../../../src/views/CheckoutView.tsx#L258) bounds the inactive mobile step's hidden class. Temporarily hiding step 2 restarted that same fade on Choose Your Area. Neither selector needed a translation or copy change.|
|Cart badge across pages|[mobile-navigation.css line 306](../../../src/components/layout/mobile-navigation.css#L306) prevents a momentary switch from the approved 260 ms cart-count-pop to the 200 ms nav-bump and back. Normal count-change feedback stays in place.|

The guards narrow only these phone rules to widths of at least 2 CSS pixels inside their existing mobile breakpoints. No JS width listener, global animation override or test-specific runtime flag was added. A 1 px wide document is the one sub-1024 exception.

## Pixel comparisons and controls

[Reusable comparison script](parity.mjs) checks the Git revision and the production build ID in each document. Run it from the project root against two separately built local servers. Example invocation for this run follows.

```
node docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 2abeebc 3002 32183 tmp/r2p/node_modules/base
```

The last argument is the path to a fresh temporary baseline checkout. The one used here is removed after verification. Build it outside node_modules first so webpack resolves the project's path aliases. The example moves the compiled temporary clone into an ignored dependency folder to exclude it from the candidate type check. The runner accepts EVIDENCE_DIR and optional PARITY_ONLY case IDs. It returns exit code 2 for pixel differences requiring review, including Home animation. It does not suppress differences with a tolerance.

An unrelated listener appeared on 3003 during an earlier run. The build ID check rejected that comparison. I restarted the baseline on 32183 and discarded the interrupted run. The candidate was the working tree at 4ac657d1 plus the three remaining source fixes included in the final commit.

Chromium 153.0.8010.12, default motion, DPR 1. One item (EP01-D02) in the browser cart for drawer, checkout and contact. The drawer opens over Shop. No authenticated QA, database writes or hosted backend. Each changed RGB pixel counts once at the original resolution. The 40 linked full-length JPGs are reduced copies. **Before** is the published [R1 default-motion Cross column](../MOB-UX-R1-RATE/REPORT.md), not a new measurement. No prior SW laptop counts exist. **After** is the new raw cross count. Repeats compare two full captures of the same build. Off disables CSS transitions only. View compares the viewport without full-page expansion.

|Case|Evidence|Before|After|Old repeat|New repeat|Off|View|
|---|---|---:|---:|---:|---:|---:|---:|
|1280-en-home|[old](1280-en-home-old.jpg) · [new](1280-en-home-new.jpg)|7|1,169|2,170|2,169|184|991|
|1280-en-shop|[old](1280-en-shop-old.jpg) · [new](1280-en-shop-new.jpg)|1,709,240|0|0|0|0|0|
|1280-en-pdp|[old](1280-en-pdp-old.jpg) · [new](1280-en-pdp-new.jpg)|66,371|0|0|0|0|0|
|1280-en-drawer|[old](1280-en-drawer-old.jpg) · [new](1280-en-drawer-new.jpg)|1,721,932|0|0|0|0|0|
|1280-en-checkout|[old](1280-en-checkout-old.jpg) · [new](1280-en-checkout-new.jpg)|1,091|0|0|0|0|0|
|1280-en-contact|[old](1280-en-contact-old.jpg) · [new](1280-en-contact-new.jpg)|311|0|0|0|0|0|
|1440-en-home|[old](1440-en-home-old.jpg) · [new](1440-en-home-new.jpg)|1,214|533|2,410|2,415|1,342|159|
|1440-en-shop|[old](1440-en-shop-old.jpg) · [new](1440-en-shop-new.jpg)|1,873,458|0|0|0|0|0|
|1440-en-pdp|[old](1440-en-pdp-old.jpg) · [new](1440-en-pdp-new.jpg)|72,252|0|0|0|0|0|
|1440-en-drawer|[old](1440-en-drawer-old.jpg) · [new](1440-en-drawer-new.jpg)|1,877,595|0|0|0|0|0|
|1440-en-checkout|[old](1440-en-checkout-old.jpg) · [new](1440-en-checkout-new.jpg)|1,096|0|0|0|0|0|
|1440-en-contact|[old](1440-en-contact-old.jpg) · [new](1440-en-contact-new.jpg)|352|0|0|0|0|0|
|1920-en-home|[old](1920-en-home-old.jpg) · [new](1920-en-home-new.jpg)|766|1,865|2,805|2,872|1,428|1,638|
|1920-en-shop|[old](1920-en-shop-old.jpg) · [new](1920-en-shop-new.jpg)|1,889,444|0|0|0|0|0|
|1920-en-pdp|[old](1920-en-pdp-old.jpg) · [new](1920-en-pdp-new.jpg)|74,237|0|0|0|0|0|
|1920-en-drawer|[old](1920-en-drawer-old.jpg) · [new](1920-en-drawer-new.jpg)|1,912,765|0|0|0|0|0|
|1920-en-checkout|[old](1920-en-checkout-old.jpg) · [new](1920-en-checkout-new.jpg)|1,093|0|0|0|0|0|
|1920-en-contact|[old](1920-en-contact-old.jpg) · [new](1920-en-contact-new.jpg)|317|0|0|0|0|0|
|1440-sw-home|[old](1440-sw-home-old.jpg) · [new](1440-sw-home-new.jpg)|—|967|2,336|2,336|57|767|
|1440-sw-shop|[old](1440-sw-shop-old.jpg) · [new](1440-sw-shop-new.jpg)|—|0|0|0|0|0|

### Interpretation

- The full-page Home differences were entirely within the hero. Changed rows were 238–584, 212–255, 228–694 and 213–623 in table order. Hero bottoms were 873, 926, 1061 and 926. No difference reached Shop By Need. A single repeat mask left 1, 1, 1 and 0 isolated hero pixels. In a separate four-frame pass the union of three same-build repeat masks explained **1,236/1,236, 737/737, 1,183/1,183 and 980/980** cross pixels. No rectangular region was excluded from scoring.
- The first 1440 EN Shop pair caught the staggered list entrance. All 6,077,551 differences also changed in the candidate repeat. I added a scroll through the grid before capture to finish each one-time reveal and reran 1440 EN, 1920 EN and 1440 SW Shop. The table uses these reruns. The other cases used the same comparison logic before adding the preparatory scroll. A normal full-height warm-up kept transition and animation listeners active throughout. No extra monitored transitions or animation replays occurred on either build during the final capture sequences.
- The earlier 957-pixel Contact viewport observation was at y=572–585, the native Choose A Problem select, separate from the badge at y=49–72. Five additional visits per verified build produced matching select crops. The original intermittent difference was not reproducible as a stable source regression. No form copy was changed.
- At 1280 I sampled the approved label and badge animations at matched 0, 80 and 140 ms positions using a separate paused-animation diagnostic. Shop, scrolled Checkout and Contact matched at all three positions. Load event counts sometimes included a second gs-swap on either revision during mounting. The source fixes preserve the approved mount effects. These samples do not certify every intermediate network or hydration frame.

## Verification

- Supplemental 1024×768 EN full-page checks also matched outside Home motion. Before/after touch probes at widths 390, 844, 1023 and 1024 returned identical card dimensions and shadow samples, sort visibility, badge animation name and step-2 visibility. The first three used nav-bump and the desktop boundary used cart-count-pop.
- `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (899 keys), `npm test --silent` (1,037 tests across 105 files) and `npm run build` (224 static pages) all passed. The build retained existing unused-quantity and ref-cleanup warnings in PdpAddBar and PhotoZoom. No changes to those components.
- The scope is local Chromium parity. A deployment and a live-site verification are outside this task.
