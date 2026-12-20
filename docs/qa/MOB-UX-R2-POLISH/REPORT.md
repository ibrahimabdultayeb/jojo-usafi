# MOB-UX R2-POLISH: Search, Cart Drawer, Menu + Language, Category/Brand

**All four P2 items are fixed on phones and tablets (<1024 px). All five checks pass. Laptop: 0 new differences.** With motion frozen, all 30 laptop captures match `main` except one Brand viewport. That viewport flickers the same way on the unchanged build (proof below). Normal-motion captures differ between two runs of the *same* build, so they cannot isolate a change.

- **Base:** `git merge setup/granular-workspace-2026-12-09` fast-forwarded this branch to `83792d72`. That commit is "main before my change" for laptop parity. `origin/main` (`e575e1c9`) is 444 source files behind and predates Round 1.
- **Environment:** production `next start -p 3005`. Both builds used the local Supabase at `127.0.0.1:54321`, via `scripts/lib/local-db-environment.mjs`. Nothing was reset or written. The terminal's injected Supabase variables point to staging and were overridden for every build and start. Only my own server, by recorded PID, was stopped.
- **Emulation:** Chromium with touch (`isMobile`, `hasTouch`) at 360×640, 390×844, 412×915, 844×390 and 768×1024, in EN and SW. Evidence is in this folder (40 JPGs, largest 51 KB). Browser emulation only; no physical device.
- **Copy:** products, prices and copy are unchanged. There is one new label, `mobileNav.inCart`: EN "{count} In Cart", SW "{count} Kikapuni". It is registered in `title-case-keys.json`.
- **Files:** `layout/QuickProduct.tsx`, `cart/CartDrawer.tsx`, `layout/StaggeredMenu.tsx`, `layout/LanguageSwitcher.tsx`, `layout/mobile-navigation.css` (mobile media queries only), `shop/ShopControls.tsx`, and the two dictionaries. `product/ProductCard.tsx` is untouched.

## 1. Search

**Change (`QuickProduct.tsx`).** The name keeps its two-line clamp. **Size** now has its own line and **price** has its own line below it, left-aligned with the name. Price is 15 px black `slate-950` with tabular figures; size is `slate-700`. Before, both shared one small grey line ("5LT · TSh 34,000"). After a "+", a solid **"✓ 2 In Cart"** badge (24 px, brand blue) sits beside the price. It pops once per change and is still under reduced motion. The "+" also gains a ring. The badge's live region stays mounted, so screen readers hear the first add too. The "+" label becomes "Increase quantity of …, … 2 in cart".

**Why a badge, not a stepper.** A − / count / + stepper is about 112 px wide. At 360 px that leaves roughly 156 px for the name, which would clip two-line names and usually cut off the scent ("Lemon Fresh"). The badge keeps the full name width and the 44 px "+".

**Measured, all 10 runs (5 sizes × EN/SW):** size and price on their own lines: **10/10**. Left edges aligned with the name: **10/10**. Clipped names: **0** in every run (6 results, all two-line). Smallest target: **44 px**. Badge contrast: **6.7:1**. Price: **20.2:1**. Size: **10.4:1**. Sideways scroll: none.

Evidence: [360 EN](r2-search-360x640-en.jpg) · [390 EN](r2-search-390x844-en.jpg) · [412 EN](r2-search-412x915-en.jpg) · [844 EN](r2-search-844x390-en.jpg) · [768 EN](r2-search-768x1024-en.jpg) · [360 SW](r2-search-360x640-sw.jpg) · [390 SW](r2-search-390x844-sw.jpg) · [412 SW](r2-search-412x915-sw.jpg) · [844 SW](r2-search-844x390-sw.jpg) · [768 SW](r2-search-768x1024-sw.jpg)

## 2. Cart drawer

**Change (`CartDrawer.tsx`, `max-lg:` classes only).** The remove "×" was a faint 16 px glyph inside an invisible 44 px box. It is now a visible **44×44 round button** with a `slate-100` fill, a `slate-300` ring and a 20 px `slate-800` icon. The name column's right padding grew from 40 px to 48 px, so the button never touches the name. Suggested items reuse the new `QuickProduct` row, with 15 px black prices on their own line. Checkout and its footer are unchanged.

**Measured (360×640, 390×844, 844×390, 768×1024, EN, one item plus two suggestions):** remove target **44×44**. Icon **20 px** at **13.3:1** against its fill. Overlap with the name: **none** (≥4 px clearance). Suggested prices: **20.2:1** at 15 px. Checkout fully on screen: **4/4**.

Evidence: [360](r2-drawer-360x640-en.jpg) · [390](r2-drawer-390x844-en.jpg) · [844](r2-drawer-844x390-en.jpg) · [768](r2-drawer-768x1024-en.jpg)
## 3. Menu + language

**Scroll affordance (`StaggeredMenu.tsx`, mobile menu only).** While more menu content sits below the edge, the scroll area's bottom 32 px fades out with a CSS mask (`data-more`). The last visible category row therefore reads as partly hidden. The fade clears once you reach the end. A `ResizeObserver` and a scroll listener keep it in sync. Focus scrolls clear of the fade (`scroll-padding-bottom: 40px`). The fade is static, so reduced motion needs nothing extra. I first tried a 56 px fade; it ghosted the whole visible row, so I shortened it.

**Language selection while switching (`LanguageSwitcher.tsx` + `mobile-navigation.css`, <1024 px only).** Before, tapping SW hid the SW label behind a spinner while EN still looked selected. Now the chosen language immediately gets the selected look: white fill and a 2 px `#1d4ed8` inset outline. **Its label stays visible**, with the spinner beside it in the wide menu buttons. The language being left turns plain (transparent, no shadow). Header switcher buttons keep their width (label only, no spinner), so the header doesn't shift. `aria-pressed` still reports the real current language; `aria-busy` marks the target.

**Measured (5 sizes × EN/SW):** the fade is on only where the menu scrolls (844×390, EN and SW; no other size scrolls) and is gone at the end: **2/2**. During switching: target marked **10/10**, label visible **10/10**, spinner present **10/10**, old language unmarked **10/10**, button height **44 px**. To measure this state, the test cancels the navigation through a dismissed `beforeunload` prompt.

Evidence: menu [844 EN](r2-menu-844x390-en.jpg) · [844 SW](r2-menu-844x390-sw.jpg) · [360 EN](r2-menu-360x640-en.jpg) · [390 SW](r2-menu-390x844-sw.jpg) · [412 EN](r2-menu-412x915-en.jpg) · [768 SW](r2-menu-768x1024-sw.jpg). Switching: [390 EN→SW](r2-language-switching-390x844-en.jpg) · [390 SW→EN](r2-language-switching-390x844-sw.jpg) · [844 EN→SW](r2-language-switching-844x390-en.jpg) · [360 SW→EN](r2-language-switching-360x640-sw.jpg) · [768 EN→SW](r2-language-switching-768x1024-en.jpg). The other sizes are in the folder.

## 4. Category / brand

**Change (`ShopControls.tsx`).** Once the removable brand chip has scrolled under the sticky filter bar, a small pill hangs just below the bar showing **"Brand: Multix"** (SW "Chapa: Multix"). It reuses the chip's existing label and appends the active category ("· Kitchen") when one is chosen. The pill is visual only (`aria-hidden`, no pointer events), because the chip and the "Filter & Sort 1" badge already expose the state to assistive technology. It fades in over 150 ms, with no fade under reduced motion or the site's reduced-motion toggle. It is `lg:hidden`, and its scroll check only runs below 1024 px.

**Measured (360, 390 EN/SW, 412, 844×390, 768):** hidden at the top while the chip is visible: **6/6**. Shown after scrolling 700 px: **6/6**. It fits the width and sits directly under the bar. Reduced-motion transition: **0 s**.

**Known compromise:** it floats over the top of the content. In 844×390 landscape it covers part of one card's small brand label. Putting it inside the fixed 52 px bar would squeeze the category tabs at 360 px.

Evidence: [360 EN](r2-brand-360x640-en.jpg) · [390 EN](r2-brand-390x844-en.jpg) · [390 SW](r2-brand-390x844-sw.jpg) · [412 EN](r2-brand-412x915-en.jpg) · [844 EN](r2-brand-844x390-en.jpg) · [768 EN](r2-brand-768x1024-en.jpg)

## Deferred: scent names on two-line product cards

Not changed: `ProductCard.tsx` belongs to another worker. The [390 brand shot](r2-brand-390x844-en.jpg) shows the issue. "Multipurpose Detergent Orange…" cuts off the scent, and sibling cards look identical. What I would change, on phones and tablets only:
1. Stop clamping the shared product-family words. Render the family ("Multipurpose Detergent") on one clamped line and the scent or variant ("Orange Fresh") on its own unclamped line, in brand colour.
2. Failing that, allow a three-line clamp below 1024 px, keeping the card's price row aligned with a fixed title block height.
Search already avoids the problem: its names never clip (0 clipped in all 10 runs).
## Laptop parity

**Result: 0 new differences.** `main` (`83792d72`) and my build were each built and served the same way: local DB, port 3005, EN, the language chooser answered, lazy images forced in, a one-item cart for Drawer. Views: Home, Shop, Brand (`/shop?brand=multix`), Drawer open over Shop, and header search with "multi" typed, at 1280×800, 1440×900 and 1920×1080. Each view was captured **full page and viewport only**. Comparison was lossless RGB with zero tolerance. Every build was captured at least twice, so the counts include a measure of capture jitter.

**Still mode** (reduced motion, CSS transitions and animations frozen). This is the deciding pass.

|View|1280 full|1280 viewport|1440 full|1440 viewport|1920 full|1920 viewport|
|---|---:|---:|---:|---:|---:|---:|
|Home|0|0|0|0|0|0|
|Shop|0|0|0|0|0|0|
|Brand|0|0 ¹|0|0 ¹|0|0 ¹|
|Drawer|0|0|0|0|0|0|
|Header search|0|0|0|0|0|0|

¹ **Brand viewport flicker exists on `main` too.** These shots flip run to run between 0 and a few dozen scattered pixels in the product grid (y 559–954), probably image decoding. I captured each build five times. `main` against itself gave 1280: 0/26/0/0, 1440: 0/46/0/0 and 1920: 6/0/282/0, at the same positions as the new-build values (40, 46/135, 282). Matching captures give **0**: `main` run c vs mine run a at 1440, `main` a vs mine d at 1920, and `main` d vs mine e at 1280. The same pages captured full page are 0 in every run.

**Normal motion** (default settings): Before/after repeats are two captures of the same build. Cross is old vs new. "New" counts cross pixels that were stable in both repeat pairs.

|Width|View|Before repeat|After repeat|Cross|"New"|
|---|---|---:|---:|---:|---:|
|1280|Home full / viewport|1,068 / 1,224|34,608 / 1,163|34,220 / 856|3 / 11|
|1280|Shop full / viewport|2,725,124 / 0|1,229,934 / 0|1,954,425 / 0|737,780 / 0|
|1280|Brand full / viewport|0 / 2|0 / 0|0 / 2|0 / 0|
|1280|Drawer full / viewport|3,511,624 / 339|2,219,753 / 38|3,224,202 / 349|225,200 / 0|
|1280|Search full / viewport|34,457 / 1,281|33,613 / 1,219|27,110 / 951|0 / 0|
|1440|Home full / viewport|26,900 / 902|44,261 / 975|43,266 / 993|74 / 12|
|1440|Shop full / viewport|3,367,370 / 0|3,749,287 / 0|2,415,892 / 0|74,007 / 0|
|1440|Brand full / viewport|0 / 0|0 / 7|0 / 0|0 / 0|
|1440|Drawer full / viewport|3,433,650 / 33|1,421,586 / 33|3,255,699 / 35|2,252,225 / 2|
|1440|Search full / viewport|45,031 / 1,054|24,333 / 581|24,300 / 583|22 / 1|
|1920|Home full / viewport|58,545 / 1,512|49,713 / 1,331|56,227 / 584|34 / 16|
|1920|Shop full / viewport|2,067,234 / 0|571,043 / 0|1,376,137 / 0|422,888 / 0|
|1920|Brand full / viewport|0 / 28|0 / 0|0 / 38|0 / 17|
|1920|Drawer full / viewport|4,920,426 / 25,865|2,902,889 / 3|4,761,547 / 25,865|77,504 / 1|
|1920|Search full / viewport|60,829 / 1,573|48,212 / 1,504|39,914 / 1,132|21 / 2|

These counts reproduce the R1 rater's finding. Normal-motion captures of the **same build** differ by up to 4.9 M pixels, from Shop card shadows, the Home hero and the grid blurred behind the drawer. Two repeats cannot mask phase-random animation, so the leftover "new" pixels are jitter, not change. Every one of those views is **0** in still mode.

There is also no mechanism for a laptop change. Every laptop-reachable edit is a `max-lg:` class, an `lg:hidden` element, a `(width < 1024px)` CSS rule, a data attribute, or a listener gated by `matchMedia("(max-width: 1023.98px)")`. `QuickProduct` and `MobileSearch` render only below 1024 px.

## Checks

|Check|Result|
|---|---|
|`npx tsc --noEmit`|pass|
|`npx eslint src --quiet`|pass|
|`npm run i18n:check`|pass (en + sw in sync)|
|`npm test --silent`|pass: 105 files, 1,037 tests|
|`npm run build`|pass (run with local-DB variables so the build never read staging)|

## Honest per-page estimate

|Page|R1 rating|My estimate|Why not higher|
|---|---:|---:|---|
|Search|8.8|**9.2**|The badge shows quantity but there is no in-place "−"; reducing happens in the drawer or cart.|
|Cart drawer|8.6|**9.1**|The stepper's own − / + icons are still 14 px glyphs (44 px targets).|
|Menu + language|8.6|**9.0**|Only short landscape scrolls. The fade is a hint, with no explicit "more" label.|
|Category / brand|8.2|**8.8–9.0**|The pill overlaps content in landscape, and the deferred scent-name clipping on cards remains (another worker owns `ProductCard.tsx`).|

These are my own estimates, not an independent re-rating.
