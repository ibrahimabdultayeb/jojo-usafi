# REDESIGN-SUPPORT-PAGES — Track Order and Contact (approved mobile redesign)

Branch `granular/jojo-content-localisation-3dce0b`, after merging `setup/granular-workspace-2026-12-09` (0d57cb79). Below 1024 px only; laptops keep today's layout. Local only: no live site, push or deploy.

## Follow-up, 23 December (after the new header, bottom bar, menu, checkout and Home)
Merged `setup/granular-workspace-2026-12-09` at `cd9c0def` first. The checks ran on a local production build on **port 3407** (3403 belongs to another worker); the server is **stopped**. Commits: `95dfdc00` (Kiswahili) and `b469ce5b` (Track Order), plus this report.

**1. Track Order: our own message under each field.** The browser's pop-up (in the browser's language) is gone: the form now does its own checks, as the report form and checkout do.
- An empty field says "Enter your order number." / "Enter the phone number you ordered with." (SW: *Weka namba ya agizo lako.* / *Weka namba ya simu uliyotumia kuagiza.*).
- A phone that isn't Tanzanian says "Enter a Tanzanian mobile number, for example 0712 884 210.", under the phone field.
- Focus moves to the first problem, and nothing is looked up.
- A server answer of "not a Tanzanian number" also lands under the phone field. The box below the form now holds only "not found" and "offline".
- The checks are exactly the server's rules (`src/lib/commerce/track-fields.ts`); a test runs the real server action to prove they agree.
- **Laptops get the same messages** (red outline, as checkout).
- Unchanged: the lookup, privacy (a wrong but valid phone gets the same answer as an unknown order), offline with Try Again, and the saved lookup from Order Received.

| | | |
|---|---|---|
| ![Empty, SW 320](followup/track-empty-sw-320.png) | ![Bad phone, EN 360](followup/track-badphone-en-360.png) | ![Laptop](followup/track-empty-en-1440-laptop.png) |
| Empty send, SW 320 | Bad phone, EN 360 | Laptop, same messages |

**2. 320×568 and 360×640: both fields and the button are above the bottom bar on arrival, in EN and SW.** Measured with [`tools/fit.mjs`](tools/fit.mjs): the header ends at 56 px and the bar starts at 508 px (320×568) and 580 px (360×640).

| Arrival | Space under the button, EN | SW |
|---|---|---|
| 320×568 before (new navigation only) | 15 px | 35 px |
| **320×568 after** | **31 px** | **51 px** |
| **360×640 after** | **103 px** | **123 px** |

- The merged header no longer shows the announcement line on this page, which made most of the room.
- On short screens (height up to 700 px) the page top and the gaps between the form's parts are now 12 px instead of 16 px (still the 4 px grid). Taller phones are unchanged.
- One case still puts the button below the bar: arriving with a saved order from Order Received (without the automatic check). Its "Check Order JU-…" panel sits above the form, and that panel's button is the main action then.

[Before](followup/arrival-en-320x568-before.png) · [after](followup/arrival-en-320x568-after.png) · [SW 320 after](followup/arrival-sw-320x568-after.png) · [SW 360×640 after](followup/arrival-sw-360x640-after.png) · [numbers](followup/fit-after.json).

**3. Rechecked with the new navigation at 320, 360×640, 390, 430, 844×390, 768 and 820, EN and SW** ([`tools/nav.mjs`](tools/nav.mjs)): **238/238 checks pass**. [EN results](followup/nav-en-320x568_360x640_390x844_430x932_844x390_768x1024_820x1180.json) · [SW results](followup/nav-sw-320x568_360x640_390x844_430x932_844x390_768x1024_820x1180.json)
- **Titles:** below the header, left-aligned, 26 px.
- **Sticky header:** it slides away scrolling down on phones and comes back scrolling up. While a text field has focus it stays put, by the header's own design, so the keyboard can't make it jump.
- **Bottom bar:** exactly one on upright phones. None on phones sideways or on tablets, where the new navigation uses the header instead.
- **Folds:** each opens.
- **`#report`, `#delivery-areas`, `#returns`:** each opens its fold, with the heading below the header and on screen. The same holds for the in-page "Report a problem" link, tapped twice.
- **Language switch from the menu** (Track Order) changes the page's language.
- **Back:**
  - Back closes the menu and keeps the page and what was typed.
  - After a language switch, the new page re-opens the menu (the navigation's own behaviour). One Back closes it, the next returns to the first language. I traced this with [`tools/lang-back.mjs`](tools/lang-back.mjs).
  - Back from Contact returns to Track Order.
- **Screen sweep:** 280 more captures of every Track Order and Contact state, now including empty send, at the same 7 sizes plus the laptop ([summary](followup/summary-followup.json)). No sideways scroll, nothing off-screen, no small tap targets below 1024 px, no page errors, no "TSh". Only the design's sizes and weights.
- **Keyboard, links and reduced motion:** 19/19 at EN 390 and SW 320.

Contact with the new header: [sideways 844×390](followup/contact-en-844x390-header.png) · [SW 768](followup/contact-sw-768.png).

**4. Kiswahili: the three fixes are applied, and still marked for native review** (`src/lib/i18n/sw-agreement.test.ts` keeps them):
- **Previous / Next agree with *ukurasa*** everywhere they stand alone as page buttons: the shop pager (`shop.paging.prev/next`), the admin list pager (`adminToolbar`) and Regular customers (`adminRhythm`). All now say *Uliotangulia / Unaofuata*. Phrases that agree with other nouns (*wiki iliyotangulia*, *siku inayofuata*, *hatua inayofuata*, Home's *Kadi Iliyotangulia*) were already right and are unchanged.
- **Rider = *msafirishaji*:** the checkout cash note ("Mlipe msafirishaji…"), the admin hand-over hint, and the admin's own term list in `sw.ts`.
- **Pack Type = *Kifungashio*:** the admin Activity Log field (was "Aina ya pakiti"). The product page doesn't show Pack Type yet; the review sheet records that it must use the same word. I did not add a dictionary key for it, to avoid colliding with the product-page builder.
- **[`SW-REVIEW.md`](../../content/SW-REVIEW.md#redesign-2026-12-23):** the marked section is now **42 phrases** in groups:
  - my 8 phrases;
  - the 18 from today's merged Shop paging and product-card work;
  - the 7 strings changed by the fixes;
  - 1 mockup phrase already in the app;
  - 8 mockup phrases not yet in the app.

  Each phrase appears once: the generator refuses duplicates and lists the 17 mockup phrases it left out: 15 that are now in the app under their own keys, and 2 mockup-only "Sample" tags. Home, navigation and checkout added no new wording; they reuse existing keys.
- **One new suggestion, not applied:** the card's low-stock note *Zipo {count}* ("N exist") loses the warning that *Zimebaki {count} tu* gives. I suggest *Zimebaki {count}*.

**Checks:** `npm run typecheck` passes. `npm run lint`: 0 errors, 17 warnings, none from this work. `npm run i18n:check` passes (2,555 keys, EN + SW in sync). `npm test` passes: **175 files, 1,893 tests**. `npm run build` passes.

---

*The first round's report follows. Its "not done" items 3 and 4 are fixed above.*

## Result
**Done.** On phones and tablets both pages now follow the approved mockup: a short left-aligned title (26 px), no breadcrumb, the shop's one button style and text rules (`shop-tokens.css`), white cards on the light page, and folds that open in place. **450 screen captures** (8 sizes × EN/SW, every state, with and without contact numbers) have no sideways scroll, nothing off the screen, no tap target under 44 px, no page errors and no "TSh". Below 1024 px they use only the design's text sizes (12/14/16/20/26 px), weights (400/600/800) and fonts (Archivo, Manrope). Keyboard, link and reduced-motion checks pass **18/18** in 5 runs. Laptops (1024 px and wider) keep today's layout; the only change there is the report errors (below).

| Mockup (left) and real build (right) | |
|---|---|
| ![Track result EN 390](side-by-side/track-result-en-390.png) | ![Contact SW 390](side-by-side/contact-sw-390.png) |

More pairs: [Track form EN 390](side-by-side/track-form-en-390.png) · [Track result SW 320](side-by-side/track-result-sw-320.png) · [Track result EN 820](side-by-side/track-result-en-820.png) · [Report form SW 390](side-by-side/contact-report-sw-390.png) · [Contact EN 820](side-by-side/contact-en-820.png).

**What the commits contain:**
- `4a401330` Part 1: Track Order.
- `052e869e` Part 2: Contact and the report form.
- `059a2a41` Part 3: Kiswahili and the review sheet.
- The final commit: the readable phone number, the number-only result heading, tools and this report.

## Track Order
`src/views/TrackOrderView.tsx`, styles in `src/views/support-pages.css`. Every rule in that file sits inside `@media (max-width: 1023.98px)`, and a test checks this.

- **Form without a box.** The fields sit on the page; the main button is Jojo blue.
- **The result is a stage timeline** built only from the order's real state (`src/lib/commerce/track-stages.ts`, all 8 shop states tested):
  - new, waiting for confirmation and confirmed: Order Received is the current stage; the status line says which of the three.
  - preparing and out for delivery: stages 2 and 3.
  - delivery did not succeed: stage 3 is marked red.
  - completed: all four stages done.
  - cancelled: no timeline; a line says the order was cancelled.

  No times are shown, so none can be invented. Screen readers hear each stage's state ("Done / Current Stage / Not Yet"). The heading shows the order number, as in the mockup; "Order" is still read out.
- **The real order details stay** under the timeline: items, total in the small-TZS style, delivery area and address. The mockup's sample order had none, but the page showed them before and a shopper needs them.
- **On phones the result replaces the form** (as in the mockup). "Track Another Order" brings the form back with what was typed still in it, and puts the cursor in the order number.
- **"What The Stages Mean" is folded**, and "Need Help?" is one quiet link at the bottom: WhatsApp when a number is set, otherwise Contact.
- **Unchanged**, wired exactly as before (tests check it):
  - the guarded lookup;
  - the offline message with Try Again;
  - "Check Your Details" for a not-found order or a bad phone;
  - the saved lookup from Order Received (now an outlined button, so only one solid blue button is on screen);
  - the automatic check from the receipt;
  - phone privacy: a wrong phone gets the same answer as an unknown order.

| | | |
|---|---|---|
| ![Form SW 320](shots/track-form-sw-320.png) | ![Delivery did not succeed SW 390](shots/track-delivery-failed-sw-390.png) | ![Offline EN 360](shots/track-offline-en-360.png) |
| Form, SW 320 | Delivery did not succeed, SW 390 | Offline: Try Again, EN 360 |

Also: [cancelled](shots/track-cancelled-en-390.png) · [saved lookup](shots/track-saved-lookup-en-430.png) · [phone sideways 844×390](shots/track-found-en-844x390.png) · [laptop, unchanged](shots/track-found-en-1440-laptop-unchanged.png).

## Contact
Files: `src/views/ContactView.tsx`, `src/components/checkout/ReportIssue.tsx` and `src/components/ui/MobileDisclosure.tsx`.

- **One list.** WhatsApp, Call and Email are rows **only when real details are set in Admin**; otherwise a "Contact Details Coming Soon" row says so. Track Your Order is always the last row. A render test covers both cases in both languages. The phone number is now shown readable ("+255 700 100 201"); the link keeps the plain number, and laptops get the same fix.
- **Report a problem, Where We Deliver and Returns fold open in place**, in one white card. Where We Deliver lists the real zones and fees, plus the address when one is set.
- **`#report` opens and reaches the form every time.** It works on arrival, on back and forward, on taps on any same-page link — including a second tap when the address already ends in `#report`, which did nothing before — and on links from other pages (Order Received, the footer, the product page). The fold scrolls into view and focus moves to it. The same works for `#delivery-areas` and `#returns`.
- **Report errors show under their own field, in the page's language, and focus moves to the first one.** The form's own checks use exactly the server's rules; a test confirms they agree in 8 cases. The browser's own pop-ups, which appear in the browser's language, are switched off. A "not a Tanzanian number" answer from the server lands under the phone field. This also applies on laptops: a shared, safe fix.
- **"What Went Wrong?"** is the mockup's pills on phones (real radio buttons: arrow keys work). Laptops keep today's dropdown.

| | | |
|---|---|---|
| ![No numbers EN 390](shots/contact-no-numbers-en-390.png) | ![Report errors SW 390](shots/contact-report-errors-sw-390.png) | ![Delivery areas SW 320](shots/contact-areas-with-numbers-sw-320.png) |
| No contact numbers, EN 390 | Empty Send: each message under its field, SW 390 | Delivery areas with test numbers, SW 320 |

Also: [with numbers SW 390](shots/contact-with-numbers-sw-390.png) · [tablet 768](shots/contact-with-numbers-en-768.png) · [laptop report errors](shots/contact-report-errors-en-1440-laptop.png).

## Kiswahili
- **Everything new is in both languages.** 8 new keys, each following the glossary:
  - Track Order: `track.stageDone/stageNow/stageNext/cancelledNote`;
  - the report form: `issue.orderRequired/phoneRequired/kindRequired/messageRequired`.

  The rest reuses the shop's existing wording, which is also what the mockup used. The translation check passes: 2,537 keys, EN and SW in sync.
- **`docs/content/SW-REVIEW.md` has one clearly marked, customer-facing section:** "NEW 23 December: storefront redesign phrases". It holds 32 phrases — the 8 above plus the 24 new mockup phrases (paging, Filter, search, photo, video, pack type, Kitchen blurb, thank-you line, name hint and others). Each has its glossary check (CONTENT-08 glossary). It is built by the sheet's generator (`sw-review/redesign.mjs`, wording read live), so it survives re-runs. My 4 suggestions:
  1. **Pack Type:** use *Kifungashio*. "Aina Ya Kifungashio" sits next to *Aina* (Category) in the same details list.
  2. and 3. **Previous / Next:** *Iliyotangulia / Inayofuata* don't agree with *ukurasa*; the agreeing forms are *Uliotangulia / Unaofuata*. Choose one pair for both the admin and the shop.
  4. **Name hint:** *dereva* → *msafirishaji*. The glossary's word for rider; the English says "rider".

  The other mockup phrases agree with the glossary and today's app ("Chuja" as the button matches "Chuja Na Panga"; "kati ya" matches the admin's paging).
- Re-running the generator also refreshed the admin tables from today's dictionaries: 5 admin strings were added by other merged work since the sheet was last built, so the row numbers moved.

## Checked
Local only: local Supabase, production build on port 3403, **stopped at the end**. My tools reached it at `[::1]:3403`, because another worker's server was also bound to `127.0.0.1:3403` (more below).

| Check | Result |
|---|---|
| Screens: 320, 360, 390, 430, 844×390, 768, 820, 1440 × EN/SW | 450 captures. **Track:** form, found (6 real states), not found, wrong phone (same answer as not found), bad phone, offline, from the receipt, saved lookup, Track Another, stages open. **Contact:** default, `#report`, empty send, bad phone, areas, returns. All **with and without** contact numbers. [no numbers](summary-no-numbers.json) · [with numbers](summary-with-numbers.json) |
| Same, measured | No sideways scroll, nothing off-edge, no failed captures, no page errors, no "TSh", no request left the machine. Below 1024 px: sizes 12/14/16/20/26 only, weights 400/600/800, Archivo + Manrope, titles left-aligned at 26 px, no breadcrumb, no tap target under 44 px |
| Keyboard, links, reduced motion ([results](keyboard/)) | **19/19** EN 390 and SW 390, after the last change; 18/18 at EN 820, SW 320 and SW 430, run before the client-side-link check was added. Covers: Track by keyboard only; Enter and Space on folds; empty Send puts focus on the first field with its message linked; the pills work with arrow keys; `#report` tapped twice; `#report` from another page; `#returns` through the footer's client-side link; with reduced motion the fold doesn't move, otherwise it fades up in 260 ms |
| Side by side with the mockup | 7 pairs in [`side-by-side/`](side-by-side/). Refined after comparing: the result heading now shows only the number; one main button per screen; no repeated "Need Help?" |
| `npm run typecheck` · `npm run lint` · `npm run i18n:check` · `npm test` · `npm run build` | Pass · 0 errors (17 warnings, none from this work) · pass · **169 files, 1,847 tests** · pass |

New tests:
- `track-stages.test.ts`: all 8 states.
- `report-fields.test.ts`: the page's checks agree with the server's.
- `contact-view.test.ts`: renders the real Contact page with and without numbers, EN/SW.
- `support-pages.test.ts`: phone-only CSS, type scale, buttons, `#report` wiring, Track wiring kept.

## Not done, and things to know
- **Test contact details were set briefly in the local database.** To check "with numbers", the `shop_settings` row held fake details for two short spells (`+255700100200/201`, `test-contact@example.test`, "TEST address"). It is **restored** to empty, as it was. The table's audit trigger logged the four updates locally, and other workers using the same local database could have seen those values meanwhile. Nothing else in the data was changed: lookups use the read-only function on existing DEMO orders, and no report was ever sent.
- **Port 3403 is shared.** Another worker's server (`granular-jojo-seo-researcher-8d507a`, `next start -H 127.0.0.1 -p 3403`) is still running. Tools that open `127.0.0.1:3403` reach theirs, not this build. I left it alone.
- ~~**Track Order's empty-field check is unchanged.**~~ **Fixed in the follow-up:** our own messages under each field.
- ~~**At 320×568 the bottom bar covers the Track Order button**~~ **Fixed in the follow-up:** both fields and the button fit on arrival at 320×568 and 360×640, EN and SW.
- **Not tested:** a real phone (emulated touch only), and full screen-reader use. Labels, focus order, the `aria-current` stage and the messages linked to fields were checked.
- **Laptop (1440):** the only flags are today's breadcrumb "Home" link (36 px) and "Back To Shopping" (19 px). Both are outside this task. The dropdown's hidden native select is a false positive.
- **Next:** merge this branch into the setup branch. The native reviewer should go through the 42-phrase section in SW-REVIEW, including the 3 fixes already applied and the new *Zipo / Zimebaki* suggestion.
