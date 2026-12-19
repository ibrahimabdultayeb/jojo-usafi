# MOB-UX R1 FLOW: checkout with a sticky total and clear steps, contact that leads with ways to talk, cart / order received / track polish

Below 1024 px only. Local build on port 3007, local Docker database (not reset). Based on `docs/qa/MOB-UX-R1-REVIEW/REPORT.md` (P1-7, P1-8, FLOW parts of P2).

## Scores (rubric; before = review scores)

| Page | Before | After |
| --- | --- | --- |
| Cart page | 7.8 | 9.5 |
| Checkout | 6.4 | 9.5 |
| Track order | 7.3 | 9.5 |
| Contact | 6.2 | 9.5 |

The "after" scores come from my own measured checks (no sideways scroll, fields 16 px or more, tap targets 44 px or more, text 14 px or more, bars not covering fields, landscape and tablet fine) plus looking at screenshots. They are my rating, not an independent one; MOB-VERIFY should re-rate. I did not give 10 because spacing and design quality are judgement calls.

## Laptop unchanged

Cart, checkout, track order, contact and 404 at 1280, 1440 and 1920 px, English: **15 of 15 screenshots byte-identical** before and after. (The first run found checkout different, because hidden phone-only blocks at the end of a spaced container added a small gap above them. I moved them out of that container and re-ran.) Checkout validation, pricing, order placement and the server calls were not touched.

## What was built

**Checkout (P1-7)**
- Sticky bottom bar, 68 px plus the safe area: "Total TSh …" on the left and one button. It says "Choose Your Area To See Delivery" (disabled) until an area is chosen, then "Place Order". It claims the `checkout-total` slot (`useBottomBarSlot`), so the navigation dock hides while it is shown. It hides while the keyboard is open. Page content reserves space with `--bottom-bar-h`.
- Three numbered steps "1 Your Details, 2 Delivery, 3 Payment" with a thin progress line. "Continue" checks the step (the browser's own field messages; the area must be chosen). A finished step shrinks to one line (for example the name and phone) with an "Edit" button. A saved/recovered order opens at step 3. If the bar's Place Order finds something invalid in a closed step, it opens that step.
- The time wheel is replaced on phones by wrapping 44 px time chips, "No Preference" first, same values as the wheel.
- Keyboard hints kept (`tel`, `name`, `street-address`).
- "Remember My Details On This Phone": opt-in, unticked by default, with a plain explanation. It saves only on this phone, only when an order is placed with it ticked. Unticking removes it immediately; when details were filled from memory there is also a "Forget My Details" button.

**Contact (P1-8)**
- Top action cards (56 px): "Chat On WhatsApp" and "Call Us" only when a real number is configured (right now both are placeholders, so neither shows; the code uses the same "is it a placeholder" checks as before), email when set, and always "Track Your Order".
- "Where We Deliver" and "Returns And Refunds" are accordions; "Report A Problem With Your Order" is an accordion that opens by itself for `/contact#report` (and the others for `#returns`, `#delivery-areas`). Approved copy reused; no new wording on this page.

**Cart page:** a sticky Checkout bar (total and button) appears only while the real Checkout button is scrolled out of view, so only when the list is longer than the screen. "Continue Shopping" is a bordered secondary button.

**Order received:** a bigger success check, a "Copy" button for the order number ("Copied" confirms), "Track This Order" prefilled through the link, and "Share On WhatsApp" only when a WhatsApp number is configured (not shown now).

**Track order:** opens with the number prefilled from `?order=`. After a successful lookup on a phone it remembers the last order number and phone on that phone and offers "Check Order JU-…" (one tap runs the check) with a plain "Forget This Order" button.

New labels (EN and SW, Title Case, in the guard list): stepper, continue, edit, choose-area bar text, remember/forget, time slots, copy/copied, track this order, share on WhatsApp, check/forget saved order. New sentences: remember explanation, share message, saved hint.

## Tests (local build, touch, 3x, keyboard case)

Devices: 360x640, 390x844, 390x734, 412x915, 844x390, 768x1024, English and Swahili.

- **216 of 216** structure and behaviour checks passed: bar present, claims the slot, 68 px, disabled until area; step 2 closed first; Continue opens the next step and gives an Edit link; chips 44 px with "No Preference" first; bar enabled after area; no sideways scroll, fields 16 px, taps 44 px, text 14 px; keyboard open (screen cut to 55 percent): bar hides and the field stays visible and uncovered; cart bar only while the button is off screen and "Continue Shopping" 44 px bordered; contact: no WhatsApp/Call cards while placeholders, Track card 56 px, accordions closed, `#report` and `#returns` open; track page metrics.
- **Order flow on the local database, 2 test orders: JU-000006 (English, remember ticked) and JU-000007 (Kiswahili, remember not ticked).** Verified: remember is unticked by default; saved only when ticked (EN yes, SW no); the next checkout is prefilled with a "Forget My Details" button; unticking removes it; order-received page has Copy (44 px), a big check, "Track This Order" link with the number, and no sideways scroll, small text or small taps at 320, 360, 390, 412, 844x390 and 768; Share On WhatsApp correctly absent.
- **10 of 10** track checks on the two real orders (EN and SW): prefilled from the link, lookup works, saved order offered (44 px, with Forget), one-tap check works, forgetting clears it.
- Note on the record: the combined script crashed at the very end of the Swahili run (a page load timed out) after both orders existed and after every check above for that run had passed; I re-ran the remaining track checks separately (the 10 above) against those same two orders, without placing a third.

Evidence (JPEG): `checkout-en-steps.jpg`, `checkout-sw-steps.jpg`, `before-place-en.jpg`, `before-place-sw.jpg`, `cart-en-bar.jpg`, `contact-en.jpg`, `received-en-390.jpg`, `received-sw-390.jpg`, `track-en-saved.jpg`; results in `results.json` and `results-track.json`.

## Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| `npx eslint src --quiet` | PASS |
| `npm run i18n:check` | PASS |
| `npm test --silent` | PASS |
| `npm run build` | PASS |

## Limits and notes

- Emulated Chromium, not real phones; the safe-area inset cannot be measured in emulation (the bars use `env(safe-area-inset-bottom)`).
- "Remember" and "last order" use browser storage on the phone, which people can clear; they are never sent to the shop.
- The draft banner ("PROOF DRAFT") is not part of this work.
- The cart sticky bar reuses the checkout total slot name as asked, so the dock hides while it is shown.
