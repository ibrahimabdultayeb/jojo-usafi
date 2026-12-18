# UI polish plan — 10 December 2026 (while you're away)

_Status: running. This page is updated as each round finishes._

## What you asked for
1. Loading animations centred when a new page opens.
2. One loading animation everywhere, not several different ones.
3. The cart button's loading animation that keeps looping: find out why and fix it.
4. Every action and its reaction audited and fixed.
5. A custom 404 ("page not found") page that matches the theme.
6. A smooth, polished, responsive site, with repeated rounds of test → rate → fix → retest.

The site already has a theme guide (`brain/DESIGN.md`). It already says page loaders must be centred and cardless, and button loaders centred inside the button with a fixed size. The code just doesn't follow it yet. Nothing new needs inventing; the job is to make the site follow its own rules.

## Who is doing what right now
All four run at the same time, each in its own copy of the project, on **Sonnet 5.5** (the mid-range model) to save your Claude limits.

| Worker | Job | What you'll get |
|---|---|---|
| Frontend | **UI-15**: one loading animation everywhere, centred on every screen size; find and fix the root cause of the cart button's loop; button "busy" states centred, fixed size, can't be clicked twice | Before/after scores, measurements, screenshots |
| Accessibility & Performance | **UI-16**: a custom 404 page in English and Kiswahili, in the site's style, with the header/footer and the five shopping categories; matching "something went wrong" pages; a real 404 code so Google treats it correctly | Before/after scores, a check that every made-up address returns a 404, screenshots |
| QA | **QA-02**: a re-runnable robot that tries every link and button on every page in both languages and records what happens: how fast, where the loader appears, whether it stops, any errors. It never places an order | A score for every flow (browsing, cart, checkout, language switch…) and a prioritised problem list |
| Design Critic | **UX-05**: a page-by-page visual review at 7 screen widths (360 to 1920) in both languages, judged against your theme guide | A score per page and a prioritised problem list with the exact file to fix |

## The loop: test → rate → fix → retest
1. **Round 1 (now):** fix the two things you named (loaders, 404) while QA and Design Critic score everything else.
2. **Round 2:** I merge the fixes, then send the worst problems from both audits (P1 = broken or ugly, P2 = clearly rough) to Frontend and Accessibility & Performance, split so they don't edit the same files.
3. **Retest:** QA re-runs its robot and Design Critic re-scores. The scores go in the scoreboard below.
4. **Repeat** until no P1 is left and every page scores 8/10 or higher, or until you're back.

Every fix must pass the site's checks (code quality, type checks, all automatic tests, the build). The "page not found" fix from earlier today must keep working. Nothing goes online: all of this stays on your computer and in the project until you say "put it on staging".

## Scoreboard
| Area | Before | After | Status |
|---|---|---|---|
| 404 / "page not found" (UI-16) | 2/10: plain default black Next.js page | 8/10: navy theme, product photos, the five categories, your header and footer | ✅ Merged. Every made-up address gives a real 404 in EN and SW; the earlier "page not found" fix still works. [Screenshots](../qa/UI-16/REPORT.md) |
| Error pages (UI-16) | Plain | Same style, with "Try again" and a way home; no technical details shown | ✅ Merged |
| Loader placement (UI-15) | 2/10 | 9/10: centred within 8 pixels at every size, EN and SW | ✅ Merged, combined with the 404 work. All checks pass, and the 404 and earlier "page not found" fix still work |
| One loader everywhere (UI-15) | 5/10: several different spinners | 9/10: one shared Lattice loader; buttons keep their size while busy | ✅ Merged |
| Smoothness of loading (UI-15) | 6/10 | 9/10 | ✅ Merged |
| Cart button loop (UI-15) | Can't be made to happen on the latest code. Staging (older code) sits behind a Vercel sign-in, so it couldn't be checked there | Lifecycle guards plus **22 new automatic tests** so a loader can't keep running | ✅ Merged. Likely cause, not proven: on the older version, a page-loading glitch (fixed in AP-03) could leave the add-to-cart spinner showing. **Confirm when the new version is on staging** |
| Every click → reaction (QA-02) | **7.6/10** overall across 254 actions (tested before today's 404 and loader fixes were merged) | **8.8/10** after UI-17: navigation and back 4→10, language switch 8→10; the cart panel stays open on 20 of 20 quick double-clicks | ✅ UI-17 merged. **Round 2 (corrected robot): 9.6/10, all 254 checks pass, nothing broken.** Only 4 shop-navigation responses take 0.33–0.40 s (2 are borderline). Frontend's shop-speed job (**UI-19**) targets exactly this. A final retest runs after the last fixes are merged. [Round 2](../qa/QA-02/round2/REPORT.md) | ✅ Robot merged; it's now the retest tool. Lowest scores: navigation and back 4/10 and the 404 page 4/10 (404 since fixed). Round-2 fixes queued: **UI-17** (Frontend) for the cart panel closing on a quick double-click and the slow responses, and **AP-05** (Accessibility & Performance) for the shop and checkout jumping while loading. [Report](../qa/QA-02/REPORT.md) |
| Page-by-page visuals (UX-05) | **8/10 whole site.** Home 8, Shop 8, Product 8, Cart 8, Checkout 8, Track order 8, Contact/footer 7, Language chooser 9, Admin sign-in 9 | | ✅ Review merged. Its one serious problem (bare 404) is already fixed. ✅ **Round 2 (UX-06) merged:** Home 8→9, Shop 8→9, Cart 8→9, 404 3→8; Product, Checkout and Track order stay at 8; Contact 7 (waiting for your details). Fixed: the search box at tablet width, full product names on phones, 44 px tap targets, the filter strip's scroll hint, one consistent heading scale and the Kiswahili cart row. No new problems across 270 page/size/language combinations. ✅ **Round 3 (UX-07) merged: whole site 9/10.** Product, Checkout and Track order 8→9; Home, Shop, Cart, Language chooser and Admin 9; 404 8; animations 8 (cart panel now quicker: 0.24 s open, 0.19 s close); Contact 7 (waiting for your details). Fixed: product details in three columns, clearer checkout and tracking fields with matching red errors. Two handoffs queued as **UI-21** (Frontend): a clear "Added ✓" on add to cart, and a one-line reason under a greyed-out "Place order". [Round 2](../qa/UX-06/AUDIT.md) · [Round 3](../qa/UX-07/AUDIT.md) |
| Speed and smoothness (AP-04) | Phone home page loads in about 3.0 s; desktop pages jump while loading (0.32); phone cart jumps (0.13) | Phone home page loads in about 1.7–2.0 s; no jumping anywhere (≈0); hero image 60% smaller; brand strip respects "Reduce motion" | ✅ Merged. [Report](../qa/AP-04/REPORT.md). **UI-19 follow-up (built, not merged yet):** on slow phones the shop page now blocks for 0.26 s (EN) / 0.31 s (SW) instead of about 0.85–1.1 s, beating the 0.4 s target; QA's test passes 254/254. The header still takes about 4.5 s to become clickable on a deliberately slowed phone (target 2.5 s, not met). **UI-18:** the cart panel now reaches the screen edge exactly (0 px). ✅ **UI-18, UI-19 and UI-20 merged** after Frontend moved the raw recordings out of the project (20 MB → 0.4 MB of evidence). New rule: no single test file over 300 KB is saved into the project. With UI-20's accessibility additions, the shop now blocks for 0.33 s (EN) / 0.37 s (SW), still under 0.4 s. |
| Shop/checkout jumping (AP-05) | Shop 0.318; empty checkout 0.538 | Worst case 0.032 (target under 0.05), EN and SW | ✅ AP-04's fix already covered both; re-measured to confirm, no code change needed |
| Keyboard and screen reader (AP-06) | 811 automated accessibility failures (counted across 4 size/language combinations); skip link didn't move focus | 668 left, all low-contrast grey text in two files other workers own; keyboard journey works start to finish; skip link fixed; shop result counts and tracking errors are announced; labels and hints darkened | ✅ Merged. Two places still lose keyboard focus: after picking a filter and after adding to cart. **UI-20** (Frontend) fixes those plus cart announcements; **UX-06b** ✅ merged: product-card price and pack-size text are now readable (0 contrast failures across 12 checks; all 646 tests pass). ✅ **UI-20 merged:** keyboard journeys 4/4 with no lost focus; 0 accessibility-checker problems across 64 page states; each cart change announced once, and the cart button says how many items it holds |
| Kiswahili on the new pages (CONTENT-10) | Some lines read like instructions or word-for-word translations | Friendlier, natural wording that matches the rest of the site | ✅ Merged. At most +11% longer, so layouts are safe. [Old vs new](../qa/CONTENT-10/review.md) |

## Also running in the background
- **Staging rebuilt with the new database key.** It's the same site version, so customers see no change: https://jojo-usafi-git-release-storefront-staging-mushus.vercel.app
- **QA's database setup: steps 2–10 of 12 done.** The safety label is installed, QA's helper tools are installed and checked, the photo-rules check now passes ("proven"), the identity check passed, and QA's **private storage folder is created**. None of your photo rules were changed.
- **Left for QA, to run under my supervision:** one storage check, the offline checks, and then the first real test run. That run creates clearly labelled test orders in the development database and cleans them up afterwards.

## What needs you when you're back
1. **Contact page details.** The Contact page still says "Contact details coming soon". Send the phone, WhatsApp, email, address and opening hours you want shown, or say "hide it until later".
2. **"Put it on staging".** Say the word and I'll put this version online for you to try. It's the only way to confirm the cart-button loop has gone, because staging needs your Vercel sign-in.
3. **Kiswahili check by a native speaker** of the new 404, error and checkout wording, whenever convenient. The team's review is done, but a native speaker should still confirm it.
