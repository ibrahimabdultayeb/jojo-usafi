# MOB-UX R2-FLOW — Checkout, Contact, Cart page, Track, 404

Phones and tablets only (<1024 px). Verified on `main` = local `setup/granular-workspace-2026-12-09` at **f481531f** (which includes R2-P0 and R2-BARS), merged clean into this branch. Earlier verification on main at 1ce0b5db gave identical results. No push, no deploy.

## Safety incident and environment

- **Incident (reported mid-task, before resuming):** this terminal's Vault variables pointed at the hosted Supabase project. Between about 04:33 and 04:40 EAT on 20 Dec, my first baseline build and the server on 3007 used it. Headless captures (30 laptop and 5 cart sessions) very likely sent anonymous `session_start`/`page_view`/`checkout_start` analytics rows to production `web_events` through `/api/events`. There was **no order, no issue report, no tracking lookup and no settings write**. The Lead has those rows in hand. Every capture from that build was discarded.
- **After resuming:** every build and server start ran `scripts/dev/Use-LocalSupabase.ps1`, plus a guard that refuses to continue unless the host is `http://127.0.0.1:54321` (keys checked by presence only; hosted access token cleared). Every test browser also **aborted any request to a non-local host and every `/api/events` call**. No database reset.
- **Test orders placed: 0.** The empty-time rule is proven on the form value the order would submit (below), and the submit path is unchanged.
- Server: `npx next start -p 3007`, started and stopped by PID (my own process only). Chromium touch emulation (`hasTouch`, `isMobile`), 1 device pixel per CSS pixel, one-line cart with EP01-D02 (TSh 41,200) unless stated.
- The "PROOF DRAFT — Free delivery …" strip in the phone shots comes from local test data in the announcement setting, not from this work.

## 1. Checkout (P1)

Files: `components/checkout/TimeChips.tsx`, `components/checkout/CheckoutBar.tsx`, `views/CheckoutView.tsx`.

**Time picker: untouched vs explicit No Preference.** Nothing is ticked at first, and a short hint says any time is fine. Tapping **No Preference** ticks it explicitly. In both states the order form sends exactly what it sent before: an empty time, so delivery notes go through unchanged. Picking a time still sends `Preferred delivery time: HH:MM`. Validation, `withDeliveryTime` and the placement code are untouched. A restored attempt with a saved time opens that time's period automatically.

**Grouping.** The 21 half-hour chips now sit in three collapsible periods: **Morning** 08:00–11:30, **Afternoon** 12:00–15:30, **Evening** 16:00–18:00. The untouched step is a hint, one chip and three period buttons, where before it was a wall of 22 chips. A period button shows the chosen time under its name when that period is closed.

Measured in all 10 runs (5 sizes × EN/SW):

| State | Ticked chips | Form value sent | Smallest target |
|---|---|---|---|
| Untouched | none | `""` | 44 px |
| Morning opened | none | `""` | 44 px (9 radios) |
| No Preference tapped | No Preference / Wakati Wowote | `""` | 44 px |
| 09:30 tapped | 09:30 | `Preferred delivery time: 09:30` | 44 px |

There was no sideways scrolling at any size.

**Sticky bar.** While the delivery fee is unknown, the bar shows **Subtotal TSh 41,200** with a **+ Delivery** line (SW: *Jumla Ndogo … + Usafirishaji*) instead of a dash. The figure is the shop's quoted subtotal. While that quote is still loading, the cart's own subtotal fills in (the same figure the Cart page shows). Once an area is chosen and priced, the bar switches back to **Total** with the server total, as before. The bar text was confirmed in all 10 runs.

**Keyboard (kept).** At 390, with the name field focused and the viewport cut to 464 px, the bar disappears, the field bottom sits at 325/464, and the bar returns after blur.

**Reduced motion.** Chip transitions measure 0.18 s normally and 0.00001 s under reduced motion (the global rule). Chips also carry `motion-reduce:transition-none`.

Evidence (each with an SW twin, swap `en` for `sw`; other sizes swap the prefix to 360/412/844/768):
[bar](390-en-checkout.jpg) · [untouched](390-en-time.jpg) · [No Preference](390-en-time-none.jpg) · [09:30](390-en-time-picked.jpg) · [SW untouched](390-sw-time.jpg) · [landscape](844-en-time-none.jpg) · [360](360-en-time-picked.jpg)

## 2. Contact (P1)

Files: `views/ContactView.tsx` (`components/checkout/ReportIssue.tsx` checked, not changed).

**Is there a verified general route?** No.
- Local `shop_settings` has `whatsapp_e164`, `phone_e164`, `contact_email` and `address_line` all **null**. ContactView already shows only configured channels, so none appear.
- `ReportIssue` → `jojo_report_order_issue` needs an order number and phone that match an order from the last 14 days. It always returns `true` and **silently drops** anything that doesn't match. A "general message" sent through it would be lost while looking sent, so I did not reuse it.

**What changed (phones/tablets only, and only when no channel is configured):** the page now states the situation using the existing approved copy, **Contact Details Coming Soon** / *Mawasiliano Yatapatikana Hivi Karibuni*. **Track Your Order** follows as the filled primary button (56 px). Then come the order-problem form, still labelled as an order problem, and Where We Deliver and Returns And Refunds. There are no `tel:`/`wa.me` links and no placeholders in any of the 10 runs. When the owner adds real numbers, the existing WhatsApp/Call/Email buttons appear first and Track reverts to the outlined style.

Evidence: [390 EN](390-en-contact.jpg) · [390 EN full](390-en-contact-full.jpg) · [360 SW](360-sw-contact.jpg) · [844](844-en-contact.jpg) · [768](768-en-contact.jpg)

## 3. Cart page (P2)

File: `views/CartView.tsx`.

- On phones and tablets a **Continue Shopping** link (44 px) sits beside "Your Cart" and wraps under it if space is short. The page's top padding and the gap before the summary are also tighter.
- The remove × now has a visible circle and **16 px** of space from the product text (was 8 px).
- The long-cart sticky bar is kept (7-line cart at 390: bar shown once the real Checkout button scrolls away).

One-line cart, Continue Shopping position (bottom of the visible area in brackets):

| Size | Before (main) | After |
|---|---|---|
| 360×640 [571] | 839–887 off | **188–232 on** (bottom button 807–855) |
| 390×844 [844] | 803–851 off | **188–232 on**, bottom button 771–819 also on |
| 412×915 [915] | 779–827 on | 188–232 on, bottom 747–795 on |
| 844×390 [321] | 803–851 off | **224–268 on** |
| 768×1024 [1024] | 803–851 on | 224–268 on, bottom 775–823 on |

Evidence: [390](390-en-cart.jpg) · [360](360-en-cart.jpg) · [844](844-en-cart.jpg) · [long cart](390-en-longcart.jpg)

## 4. Track (P2)

File: `views/TrackOrderView.tsx`.

- Under the Order Number field there is now help text: *It starts with JU- and is shown on your order confirmation.* (SW: *Inaanza na JU- na ipo kwenye uthibitisho wa agizo lako.*). It sits 6 px below the field, and the field's `aria-describedby` points at it. Phones/tablets only.
- On phones the existing help route (**Ask On WhatsApp**) now sits **before** "What The Stages Mean". This uses a flex `order-first` below 1024 px; laptop order is unchanged.
- **Limit:** that route only renders when a real WhatsApp number is configured. It isn't locally, so the new position is verified in the code only, not in a screenshot.
- The saved-order shortcut and **Forget This Order** control are untouched.

Evidence: [390](390-en-track.jpg) · [360](360-en-track.jpg) · [844](844-en-track.jpg)

## 5. 404 (P2)

File: `components/ui/recovery.css`. The 404 layout lives in the shared `RecoverySurface`; `NotFoundView.tsx` only wraps it, so it needed no edit. The error screen gets the same phone treatment.

- **Phones (<768 px):** Back To The Shop and Back Home are full width and 54 px tall, primary first (360: both 20–340).
- **Below 1024 px:** the text-only **Need A Hand? Contact Us** link sits below a divider with 24 px of space, clearly apart from the two buttons (44 px target).
- At 768 and 844 the two buttons stay side by side, which fits.

Evidence: [390](390-en-404.jpg) · [360](360-en-404.jpg) · [844](844-en-404.jpg) · [768](768-en-404.jpg)

## Laptop parity

- **Method:** I built main and this branch from the same tree (only `src` swapped; nothing outside `src` differs). EN, one-item cart, Chromium at 1280×800, 1440×900 and 1920×1080. Lazy images were scrolled in and the page given 4 s to settle. Full-page and viewport-only PNGs were compared pixel by pixel with zero tolerance. Each build was captured twice, and pixels that changed between repeats of the same build would have been masked; none did.

| Comparison | Captures | Differing pixels |
|---|---:|---:|
| main vs branch (Cart, Checkout, Track, Contact, 404 × 3 widths × full/viewport) | 30 | **0** |
| main repeat vs main | 30 | 0 |
| branch repeat vs branch | 30 | 0 |

**Zero new differences, and zero raw differences.** Before/after JPGs: [1280 checkout before](laptop-1280-checkout-before.jpg) / [after](laptop-1280-checkout-after.jpg) · [1280 contact before](laptop-1280-contact-before.jpg) / [after](laptop-1280-contact-after.jpg) · `laptop-<width>-<page>-<before|after>.jpg` for the rest.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit` | pass |
| `npx eslint src --quiet` | pass |
| `npm run i18n:check` | pass: 905 keys, EN + SW in sync |
| `npm test --silent` | pass: 106 files, 1,043 tests |
| `npm run build` | pass |

New labels (Title Case, EN + SW, registered in `title-case-keys.json`): Morning/Asubuhi, Afternoon/Mchana, Evening/Jioni, + Delivery/+ Usafirishaji. New sentences: `checkout.timeHint` and `track.orderNumberHelp`. No prices or approved copy changed.

## Rubric estimate

My honest estimate, not an independent rating.

| Page | R1 rating | My estimate | Why not higher |
|---|---:|---:|---|
| Checkout | 7.9 | **9.0** | All four requests are met. Opening a period is one extra tap for customers who want a time. |
| Contact | 7.1 | **8.3** | Honest and Track-led, but no general contact route exists until the owner enters numbers. With numbers configured I'd expect ≥ 9. |
| Cart page | 8.4 | **9.1** | Continue Shopping is on screen at every size. It now appears twice on phones (top link + summary button). |
| Track | 7.8 | **8.8** | Field help is in place. The help route only appears once WhatsApp is configured, so locally there's still no help beyond the hint. |
| 404 | 8.2 | **9.1** | Full-width buttons on phones and a separated Contact link. On tablets the buttons stay side by side by design. |

## Owner actions

- **Enter the real WhatsApp and phone numbers (and email if wanted) in Admin → Settings.** Until then Contact can only offer Track, order-problem reports and delivery/returns information, and Track's "Ask On WhatsApp" help stays hidden. The code shows these channels automatically once they are set; no placeholders are ever shown.
