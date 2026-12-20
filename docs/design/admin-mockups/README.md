# Staff admin mockups (ADMIN-UI W3-MOCKUPS)

Static designs of five redesigned admin pages for the Owner to approve before anyone builds them. Docs only: nothing under `src/` changed.

## How to open them

Start at **[index.html](index.html)**. It links to the five pages, explains the look, and has a legend of which kit or React Bits piece each element uses.

- Each file is self-contained: inline CSS and a little inline script. There are no fonts, images or requests from outside, and no build step. Double-click a file to open it in a browser.
- One file holds both the desktop and the phone layout; below 820 px wide it switches to the phone shell with the bottom dock. Add `#rail` to the address, or use the panel button, to see the collapsed sidebar.
- Hover and keyboard focus are visible everywhere. Cards light their edge under the mouse, and every control gets a blue focus ring.
- Screenshots are in [`docs/qa/ADMIN-UI-MOCKUPS/`](../../qa/ADMIN-UI-MOCKUPS/). Each page is captured at 1440 × 900, 2560 × 1440 and 390 × 844, plus Overview with the collapsed rail at 1440 and 2560. They are full-page captures with reduced motion. In them the phone dock, the toast and the Save bar are pinned where they land once you scroll to the bottom.
- Checked in Chromium (Playwright) on the local files:
  - no sideways scrolling at any captured size, no outside requests and no script errors;
  - a click-through passed 16 of 16 checks: sidebar rail, switch, in-place change and Undo (including Esc), review checks unlocking Resolve, and press-and-hold (a short press does nothing; 1.5 s confirms);
  - also passed: ScrubField keys and drag with its live preview, JellyRadio, the Save bar and its toast, and settings scroll-spy.

| Page | What it shows |
|---|---|
| [overview.html](overview.html) | Prioritised "Right now" queue, StatTile KPI row, the dense summary line split into four facts, trend, pipeline, best sellers, stock watch |
| [orders.html](orders.html) | One row shape, truthful actions with Undo, one toolbar style, phone cards |
| [order.html](order.html) | Next step first, linked issue with review checks, Status Mark timeline, Call button, press-and-hold for cancel and failed delivery |
| [products.html](products.html) | Shared record layout for Products, Inventory and Media; stock bars; visibility switch; stock adjust with ScrubField and JellyRadio |
| [settings.html](settings.html) | Form-width page, section list with scroll-spy (segment on phones), switches, JellyRadio, sticky Save bar, toast |

## Audit fixes each page answers

Numbers refer to "Top 15 fixes by impact" in [ADMIN-UI-AUDIT/REPORT.md](../../qa/ADMIN-UI-AUDIT/REPORT.md). Fixes 1–3 (rail width, end of navigation, account area) were already built in the new sidebar. Every mockup uses that sidebar unchanged, at its real sizes (276 px open, 72 px rail, 38 px rows, 40 px rail targets).

**Overview**
- **4: Width suited to the job.** The page uses the wide tier (1,600 px), not today's 1,360 px. The "Right now" queue goes six across when the page is wide enough, and 3 × 2 at 1440 with the sidebar open. A container query follows the sidebar state, not just the window.
- **5: One KPI structure.** Five StatTiles share the same four rows (label, figure, change, footnote), so no tile has an empty middle. Sessions and Purchase conversion say "No comparison yet" instead of drawing a trend they don't have. Only tiles with daily data get a sparkline.
- **6: Work queue visible.** New and failed orders come first, larger and tinted, each naming the oldest waiting order. On phones it's a 2 × 2 grid with a labelled "2 more stages" control instead of a sideways scroll.
- The audit's dense line "Orders placed (excl. cancelled) · By placement date 45 · Product sales…" becomes four labelled facts. Each has its basis in plain words, and website tracking is a 2-of-7-days meter.
- **11** (best-seller names wrap, size always visible) and **13** (one control size and radius).

**Orders**
- **7: Truthful list actions.** Every row has a quiet "Open". A solid blue button appears only where the click changes the order on the spot (Start preparing, Send out for delivery), and it turns into Undo on a 5-second fuse. New orders say "Call to confirm" as text, because confirming needs a call first.
- **9: Scannable.** Order, customer, amount, status and next step sit in fixed columns. The customer and amount columns are capped so names never sit far from their amounts at 2560. Phone cards are about 120–170 px, against today's 10,207 px page of tall cards.
- **8:** an order with an open issue says so in the row, with a full-size link to the issue.
- **4** (wide tier) and **13** (search, dropdowns and status tabs share one height and corner).

**Order detail**
- **7:** one prominent next step at the top, with the money to collect in it.
- **8: Issue review path.** The linked issue sits on the order page with the customer's own words. Two review checks (SpringCheck) must be ticked before "Resolve issue" becomes the primary button. Review and resolution are separate.
- The audit's two-row stage strip on phones (six stages wrapping 3 + 3) becomes a single timeline. It is one row on desktop and a vertical list on phones, using Status Mark ticks, the current arc and the idle ring.
- **12: Fewer accidental changes.** "Mark delivery failed" and "Cancel order" use press-and-hold, with a line under each that explains its effect. The same pattern is proposed for switching off a staff member.
- **11** (item names wrap with the size chip; amounts right-aligned) and **13**.

**Products**
- **10: Shared record layout.** One record (photo, name, size, price, stock, visibility, open) for Products, Inventory and Media. The headers line up with the rows at every width, and the phone record keeps the same parts.
- **11: Names protected.** Names wrap and are never cut off, the size is a chip in its own column, and prices are right-aligned. The margin sits under the price; with no cost price it says so.
- **4:** at 2560 the record gains Category and Cost columns instead of stretching gaps, using a container query.
- Stock adjust: ScrubField for the change in units (drag, arrows, or tap to type) and JellyRadio for the reason, with a live "after saving" preview. Prices stay typed fields, as the catalogue recommends.

**Store Settings**
- **4: Width suited to the job.** Form tier (880 px). Phone numbers get short fields and email a medium one. The Save bar stays next to the fields.
- The remote "6 things are still needed" block becomes a progress line in the header and a "Needed before opening" tag on each empty field. The section list shows "3 needed".
- **13:** one field and button style; one solid blue button (Save).
- **14 (in part):** language becomes an explicit choice (website language, staff default). The mockups themselves are in English only. Kiswahili label lengths still need a check at 390 px when this is built.

**Not covered by these five pages:** fix 15 (recovery and empty states) and the Team & Permissions page (fix 12 is shown only as the press-and-hold pattern).

## Notes for the people who build these

- **Kit A bug found while drawing Overview.** `kit.css` puts `container-type: inline-size` on `.kit-stat`. In Chromium that switches the tile's subgrid off, so when one label wraps (for example "Average order value" at 1440) the figures and footnotes stop lining up across the row. Moving the size query onto the value slot (`.kit-stat__value`) fixes it; [overview.html](overview.html) shows the working version. The kit report's "equal heights" check passed because the tiles still stretch to equal height; it didn't check slot alignment.
- The sizes, colours and radii come from `admin.css` and `kit.css`: page #0b0c0e, surfaces #121417 and #181b1f, 9 % hairlines, 12 px cards, 10 px controls, 44 px targets (48 px on phones). Status marks use the kit's geometry. In-progress states show how far along they are with the arc (Confirmed 35 %, Preparing 60 %, Out for delivery 85 %).
- New sections in Store Settings (**Alerts**, **Language & prices**) are marked "New". They are proposals and are not in the app today.
- The demo data matches across pages: JU-000266 (Neema Kimaro, Masaki, TSh 195,700, late-delivery issue) appears in Orders and in the order detail. Zaptic Antiseptic 250ML (6 left) appears in Stock watch and in Products.

## Questions for the Owner

1. **How bold should the hover glow be?** Today's kit lights a 160 px patch of the card edge at 55 % blue, mouse only, and never on phones. *Recommendation:* keep it as is, on Overview tiles and cards only, never on list rows. It is the only "light" in the workspace and it should stay a hint.
2. **Should wide pages stop at about 1,600 px on your 2560 monitor?** The mockups cap Overview and lists there. That leaves about 340 px either side with the sidebar open, instead of today's 436 px. *Recommendation:* keep the 1,600 px cap. Lists use the extra room for more columns (Products adds Category and Cost) rather than stretching rows.
3. **Can "Start preparing" and "Send out for delivery" act straight from the Orders list, with 5 seconds to Undo?** The alternative is always opening the order first. *Recommendation:* yes for those two only. Anything involving money, a customer call or cancelling still opens the order.
4. **Store Settings: one Save button, or save each field as you leave it (today)?** *Recommendation:* the Save bar shown here, with a warning if you leave the page with unsaved changes. It makes it clear what changed and gives you one moment to check.
5. **Should the new settings sections ship with the redesign?** These are Alerts (new-order sound, WhatsApp on failed delivery, daily summary, low stock) and Language & prices (website language, "TSh 34,000" or "34,000/="). *Recommendation:* ship the redesign with today's fields first. Add these two once WhatsApp sending is ready, so no switch promises something that doesn't happen yet.
