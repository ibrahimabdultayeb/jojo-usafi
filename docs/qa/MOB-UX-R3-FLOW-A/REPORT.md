# MOB-UX-R3-FLOW-A — Checkout and Track Order on phones

Fixes for the independent review's issue 2 and its Checkout and Track rows ([MOB-UX-R3-RATE](../MOB-UX-R3-RATE/REPORT.md)). Phones and tablets only. Laptops (1024 px and wider) are unchanged, as measured below.

Base: `setup/granular-workspace-2026-12-09` at `0c216988`. Commits: `84497c95` (time picker), `608a3fdc` + `ad78e96e` (Track Order), `cad6095b` (checkout bar), then this report. Not pushed or deployed. Local Supabase only (`Use-LocalSupabase.ps1` → `http://127.0.0.1:54321`). **No order was submitted**: Place Order was never pressed. The only lookup was one Track search for a made-up order number, which only reads.

## What changed, in plain English

**1. The checkout bar now tells you the next step.** Before, while only "Your Details" was open, the bar at the bottom was greyed out and said "Choose Your Area To See Delivery", pointing at a later step. Tapping it did nothing. Now:
- The subtotal stays on the left exactly as before.
- With Details open, the button says **Continue To Delivery** (SW **Endelea Kwa Usafirishaji**). Tapping it jumps to the first field still empty or wrong (for example Full Name) and shows what's missing. Once Details is complete it opens Delivery.
- When Delivery opens and no area has been chosen, **the area list opens by itself**, and the bar says **Choose Your Area** (SW **Chagua Eneo Lako**). Tapping the bar also opens the list.
- With an area chosen, the bar says **Continue To Payment** (SW **Endelea Kwa Malipo**). It checks the directions field first.
- On Payment, or once both earlier steps are done, it says **Place Order** and works exactly as before: greyed out until the delivery price is known.
- Only one bottom bar shows at a time. The checkout bar still owns the bottom edge (`data-bottom-bar="checkout-total"` throughout).

**2. Opening a delivery-time group no longer hides its times.** Before, tapping Morning, Afternoon or Evening opened the times underneath the pinned bar, up to **92 px hidden**. Now the page scrolls just enough that every time sits **12 px clear of the bar**. It never scrolls the group buttons up under the header. With reduced motion it jumps instead of gliding. The existing rules are kept: nothing is pre-selected, and leaving it untouched still counts as No Preference (sent time is empty). Field clearance above the keyboard (`KeepFieldVisible`) is untouched.

**3. Track Order fits a small phone.**
- The "ORDER TRACKING" badge is hidden on phones (the page title already says it). Laptops still show it.
- Both fields are now above the bottom menu at 360×640. The phone field ends at 555 px with the menu starting at 584 px; before, it ended at 621 px, underneath the menu.
- A **Need Help?** link sits right after the order-number hint. It opens WhatsApp when the shop has set that up, otherwise the Contact page (WhatsApp isn't configured yet, so today it goes to Contact). The separate help card moved there on phones; laptops keep the card.
- A failed lookup now scrolls into view and offers a way forward:
  - **Check Your Details** (SW **Kagua Taarifa Zako**) puts the cursor back in the order number, selected ready to retype, or in the phone number if that was the problem.
  - **Need Help?** opens WhatsApp or the Contact page, as above.
  - If the service was briefly unavailable, the button is **Try Again** (SW **Jaribu Tena**), which sends the search again.

New text exists in English and Swahili and is registered in the Title Case test (`title-case-keys.json`).

## Before and after (measured)

`flow.mjs` walks both builds with touch: `main` at `0c216988` on :3010 and this branch on :3006. Results: [`results-before.json`](results-before.json), [`results-after.json`](results-after.json).

| Check | Before (main) | After |
|---|---|---|
| Bar with only Details open (360 EN / SW) | "Choose Your Area To See Delivery", **disabled**; tap does nothing | "Continue To Delivery" / "Endelea Kwa Usafirishaji"; tap focuses **Full Name** |
| When Delivery opens | Area not offered; bar unchanged | Area list **open**, focus on Delivery Area; bar "Choose Your Area" |
| After choosing an area | "Place Order" (from any step) | "Continue To Payment", with the delivery-inclusive Total |
| Times pre-selected | 0 | 0 (kept) |
| Opened times vs bar | **−92 px** (hidden under it) | **+12 px** clear, at every size |
| Track 360×640: phone field bottom / menu top | **621 / 584** (under the menu) | **555 / 584** |
| Track badge on phones | shown | hidden |
| Help beside the order-number hint | none on phones (no WhatsApp set up) | "Need Help?" → Contact page |
| Failed lookup | message only, no actions (at 360 EN and SW it ended up behind the menu) | in view, "Check Your Details" + "Need Help?"; retry focuses and selects the order number |

The after-checks pass at every required size: 360×640 EN and SW, 390×844, 412×915, 844×390, 768×1024 (all touch) and 390×844 with reduced motion. The one expected exception is Track in landscape 844×390: there's no bottom menu there and only 390 px of height, so the phone field is reached by scrolling.

### Screens
| Size | Checkout start | Delivery opens | Time group open | Track | Failed lookup |
|---|---|---|---|---|---|
| 360 EN before | [jpg](before-360-en-checkout-start.jpg) | [jpg](before-360-en-checkout-delivery.jpg) | [jpg](before-360-en-checkout-time.jpg) | [jpg](before-360-en-track-start.jpg) | [jpg](before-360-en-track-error.jpg) |
| 360 EN after | [jpg](after-360-en-checkout-start.jpg) | [jpg](after-360-en-checkout-delivery.jpg) | [jpg](after-360-en-checkout-time.jpg) | [jpg](after-360-en-track-start.jpg) | [jpg](after-360-en-track-error.jpg) |
| 360 SW before | [jpg](before-360-sw-checkout-start.jpg) | [jpg](before-360-sw-checkout-delivery.jpg) | [jpg](before-360-sw-checkout-time.jpg) | [jpg](before-360-sw-track-start.jpg) | [jpg](before-360-sw-track-error.jpg) |
| 360 SW after | [jpg](after-360-sw-checkout-start.jpg) | [jpg](after-360-sw-checkout-delivery.jpg) | [jpg](after-360-sw-checkout-time.jpg) | [jpg](after-360-sw-track-start.jpg) | [jpg](after-360-sw-track-error.jpg) |
| 390 EN before | [jpg](before-390-en-checkout-start.jpg) | [jpg](before-390-en-checkout-delivery.jpg) | [jpg](before-390-en-checkout-time.jpg) | [jpg](before-390-en-track-start.jpg) | [jpg](before-390-en-track-error.jpg) |
| 390 EN after | [jpg](after-390-en-checkout-start.jpg) | [jpg](after-390-en-checkout-delivery.jpg) | [jpg](after-390-en-checkout-time.jpg) | [jpg](after-390-en-track-start.jpg) | [jpg](after-390-en-track-error.jpg) |
| 412 EN after | [jpg](after-412-en-checkout-start.jpg) | [jpg](after-412-en-checkout-delivery.jpg) | [jpg](after-412-en-checkout-time.jpg) | [jpg](after-412-en-track-start.jpg) | [jpg](after-412-en-track-error.jpg) |
| 844×390 EN after | [jpg](after-844x390-en-checkout-start.jpg) | [jpg](after-844x390-en-checkout-delivery.jpg) | [jpg](after-844x390-en-checkout-time.jpg) | [jpg](after-844x390-en-track-start.jpg) | [jpg](after-844x390-en-track-error.jpg) |
| 768 EN after | [jpg](after-768-en-checkout-start.jpg) | [jpg](after-768-en-checkout-delivery.jpg) | [jpg](after-768-en-checkout-time.jpg) | [jpg](after-768-en-track-start.jpg) | [jpg](after-768-en-track-error.jpg) |
| 390 EN reduced motion after | [jpg](after-390-en-rm-checkout-start.jpg) | [jpg](after-390-en-rm-checkout-delivery.jpg) | [jpg](after-390-en-rm-checkout-time.jpg) | [jpg](after-390-en-rm-track-start.jpg) | [jpg](after-390-en-rm-track-error.jpg) |

All 50 JPGs are linked above; the largest is 40,056 bytes.

## Laptop: zero new differences

- **R2 parity script** (`docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 0c216988 3006 3010 tmp/r3a/node_modules/base`):
  - Shop, PDP, cart drawer, Checkout and Contact show **0 differing pixels** at 1280×800, 1440×900 and 1920×1080 EN, and so does Shop at 1440 SW. The full-page, viewport, settled and transitions-off counts are all 0, with no motion events.
  - Home differed with motion on: 746 / 1,342 / 1,710 / 1,360 px. But **0 of those were stable**: Home's moving hero changed by 1,900–2,750 px between two shots of the *same* build. That matches the R3 review's finding.
- **Controls the script does not cover** (`laptop-extra.mjs`, two shots per build): Home with CSS motion off, Track Order (empty form) and Track Order after a failed lookup. All are **0 differences** at 1280, 1440 and 1920 EN and 1440 SW, with 0 within-build repeat change.

## The five checks
`npx tsc --noEmit` ✓ · `npx eslint src --quiet` ✓ · `npm run i18n:check` ✓ (911 keys, EN and SW in sync) · `npm test` ✓ (106 files, 1,043 tests, including the Title Case test for the new labels) · `npm run build` ✓.

## Scores (R3-RATE criteria, my own estimate)

1 First impression · 2 Hierarchy · 3 Navigation and findability · 4 Thumb reach · 5 Readability · 6 Product presentation · 7 Purchase path · 8 Feedback and delight · 9 Consistency and polish · 10 Perceived performance

|Surface|1|2|3|4|5|6|7|8|9|10|Mean|
|---|---|---|---|---|---|---|---|---|---|---|---|
|Checkout|8→8|9→9|8→**9**|9→9|8→8|8→8|9→9|8→**9**|9→9|8→8|**8.4→8.6**|
|Track|8→**9**|9→9|8→**9**|8→**9**|8→8|7→7|8→**9**|8→**9**|8→8|9→9|**8.1→8.6**|

Why each change:
- **Checkout, 3 (navigation):** the bar now names the step you're on and the next one.
- **Checkout, 8 (feedback):** a tap always does something useful: it focuses the missing field, opens the area list or moves on. The opened times are never hidden.
- **Track, 1 (first impression):** less clutter above the form, and the whole form is visible on arrival.
- **Track, 3 (findability):** help is right beside the hint.
- **Track, 4 (thumb reach):** both fields and the retry button are above the menu.
- **Track, 7 (path to the goal):** a failed search leads straight back to the field to fix.
- **Track, 8 (feedback):** the error is in view with clear actions.

Product presentation, readability and perceived performance didn't change. In the review's arithmetic (each whole point is 1/120 of the site mean), the seven raised points would move the site from **1020/120 → 1027/120 (8.5000 → 8.5583)**. That's my estimate, not an independent score.

## Notes and limits
- At 360 px the area list, when open, extends a little over the top of the bar. That's the shared dropdown's own viewport sizing, the same as when it's opened by hand. It closes on choice and the bar comes back. I didn't change the shared dropdown (other areas own it).
- Not tested: a physical handset, a real on-screen keyboard (headless Chromium can't open one), and WhatsApp as the help target (it isn't configured yet). The Contact fallback was checked in EN (`/contact`) and SW (`/sw/contact`).
- Test notes for whoever re-runs this:
  - A first visit shows the one-time language chooser; the scripts answer it first.
  - Buttons near the bottom must be scrolled clear of the menu before a simulated tap, or the tap lands on the menu.
- Files touched: `src/views/CheckoutView.tsx`, `src/components/checkout/TimeChips.tsx`, `src/views/TrackOrderView.tsx`, both dictionaries and `src/lib/i18n/title-case-keys.json`. None of the files owned by other workers were touched (product cards, cart drawer, cart page, shop controls, PDP, home, menu, 404).

## Re-running
```
. ./scripts/dev/Use-LocalSupabase.ps1
npm run build; npx next start -p 3006                       # this branch
# baseline: git clone . tmp/r3a/base; checkout 0c216988; build it there (webpack aliases fail
# under node_modules), then move it to tmp/r3a/node_modules/base (keeps it out of tsc);
# npx next start tmp/r3a/node_modules/base -p 3010
node docs/qa/MOB-UX-R3-FLOW-A/flow.mjs after 3006
node docs/qa/MOB-UX-R3-FLOW-A/flow.mjs before 3010 360-en,360-sw,390-en
node docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 0c216988 3006 3010 tmp/r3a/node_modules/base
node docs/qa/MOB-UX-R3-FLOW-A/laptop-extra.mjs 3006 3010
```
