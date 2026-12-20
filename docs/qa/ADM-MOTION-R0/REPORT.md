# ADM-MOTION-R0 — Admin motion & flow audit (read-only baseline)

Date: 20 Dec 2026 · Build: `5c9ab203` (production `next build` + `next start -p 3006`) · Signed in as the disposable LOCAL Owner (`proof.owner@example.test`).
No `src/` file was changed. Nothing pushed or deployed. Only the local Supabase (127.0.0.1:54321) was used.

> **Environment warning found during setup:** the terminal's Vault-injected `NEXT_PUBLIC_SUPABASE_URL` points at the **hosted** project, not the local stack. For this audit the three Supabase variables were overridden in-session from `npx supabase status -o env` (values never printed) and verified local before building. Anyone repeating this round must do the same, or the seed script refuses to run and the build would talk to production.

## How this was measured

* **Harness** (kept in this folder, re-runnable): `capture.mjs` (walks every route/interaction, 134 strips in `strips/`, each one JPG ≤ 72 KB), `strip.mjs` (frame-strip + recorder), `summarize.mjs` → [`results/SUMMARY.md`](results/SUMMARY.md) (one row per interaction: every animation's name/duration/easing/target, DOM changes with real-ms timestamps, layout-shift score, focus before→after), `probe-status.mjs` → [`results/probe-status.json`](results/probe-status.json) (order-status timeline sampled every 100 ms).
* **Accurate frames:** Chrome's animation clock is slowed to 0.25× through CDP (`Animation.setPlaybackRate`). CSS animations, CSS transitions and Web Animations run 4× slower while network and JS run at full speed, so frames labelled "60 ms anim" really are 60 ms into the animation even though a screenshot costs ~40 ms. Frames: 0, 60, 120, 200, 400 ms + "settled". Route changes and page loads are shot at real speed (0/100/200/400/800/1600 ms) because waiting time is what matters there. rAF-driven JS (the KPI count-up) is not slowed and is labelled in real ms.
* **"Animates" vs "pops":** an interaction *animates* when a CSS/WAAPI animation is recorded on the element that changed; it *pops* when DOM nodes are added/removed or swapped with no animation on them (both are visible in SUMMARY.md and in the strip).
* **CLS** = summed `layout-shift` entries in the window after the action (bracketed: excluding shifts within 500 ms of input). Animated movement also counts as shift, so a high CLS on an *animated* fold is reported as "animated reflow", not as a jump.
* **Viewports:** 1440×900 (main), 1920×1080 (spot), 768×1024, 390×844 (touch + mobile UA), expanded and collapsed sidebar, `prefers-reduced-motion: reduce` on and off, SW (`?lang=sw`) on 3 screens.
* **Writes made (local demo only):** ~6 orders advanced one step, one staff note added, one issue resolved, one cost price entry (EP05-A02 = 20 000), Featured toggled on and off, a photo uploaded to EP14-A01 and removed again (verified back to "Add a photo"), website draft made and discarded. The offer-price test was cleared before blur and verified empty afterwards.

## (a) Scores

0–10 per criterion; "–" = not applicable to that screen (mean taken over applicable criteria).
C1 Continuity · C2 Feedback · C3 Loading · C4 Lists/filters · C5 Overlays · C6 Navigation · C7 Timing/easing · C8 Layout stability · C9 Reduced motion & a11y · C10 Polish

| Screen | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 | C10 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Auth (sign-in, forgot, set password, setup) | 6 | 6 | 6 | – | – | 4 | 5 | 6 | 6 | 6 | **5.6** |
| Loading / error / 404 states | 4 | – | 5 | – | – | 4 | 6 | 6 | 6 | 5 | **5.1** |
| Shell: sidebar + branched menu (desktop) | 4 | 6 | – | – | 7 | 4 | 6 | 3 | 5 | 7 | **5.3** |
| Shell: phone/tablet nav (sheet + bottom nav) | 4 | 5 | – | – | 5 | 4 | 6 | 5 | 6 | 4 | **4.9** |
| Overview | 5 | 5 | 6 | 4 | 4 | 5 | 6 | 4 | 6 | 6 | **5.1** |
| Orders list | 5 | 5 | 5 | 5 | 7 | 4 | 7 | 7 | 5 | 6 | **5.6** |
| Order detail | 4 | 5 | 5 | 4 | 6 | 4 | 5 | 7 | 4 | 4 | **4.8** |
| Order Issues | 3 | 4 | 5 | 3 | – | 4 | 6 | 4 | 3 | 3 | **3.9** |
| Products list | 5 | 5 | 5 | 5 | 7 | 4 | 7 | 7 | 5 | 6 | **5.6** |
| Product editor (photo, save) | 4 | 6 | 5 | – | 4 | 4 | 6 | 6 | 5 | 4 | **4.9** |
| Cost Prices (upload + editor) | 3 | 4 | 5 | 3 | – | 4 | 6 | 5 | 5 | 3 | **4.2** |
| Inventory | 5 | 5 | 5 | 5 | 7 | 4 | 7 | 7 | 5 | 6 | **5.6** |
| Customers list | 5 | 5 | 5 | 5 | 7 | 4 | 7 | 7 | 5 | 6 | **5.6** |
| Customer detail | 5 | – | 5 | 5 | – | 5 | 7 | 7 | 5 | 5 | **5.5** |
| More hub | 5 | – | 5 | 4 | – | 4 | 7 | 7 | 5 | 4 | **5.1** |
| Delivery Zones | 5 | 5 | 5 | 5 | 6 | 4 | 7 | 7 | 6 | 5 | **5.5** |
| Media Library | 5 | 5 | 5 | 5 | 7 | 4 | 7 | 7 | 5 | 5 | **5.5** |
| Store Settings (logo uploader) | 4 | 4 | 5 | – | – | 4 | 7 | 6 | 5 | 4 | **4.9** |
| Team & Permissions (staff) | 5 | 5 | 5 | 5 | 7 | 4 | 7 | 7 | 6 | 6 | **5.7** |
| Catalogue Sync | 4 | 5 | 5 | 4 | – | 4 | 7 | 7 | 5 | 3 | **4.9** |
| Website settings | 4 | 6 | 5 | – | 6 | 4 | 6 | 6 | 5 | 4 | **5.1** |
| Activity Log | 5 | 5 | 5 | 5 | 7 | 4 | 7 | 7 | 5 | 5 | **5.5** |
| Reports (Analytics) | 5 | – | 5 | 4 | – | 4 | 7 | 7 | 5 | 4 | **5.1** |
| Website Journey | 2 | 3 | 4 | 4 | 2 | 2 | 5 | 6 | 5 | 4 | **3.7** |
| **Whole admin (mean of screen means)** | | | | | | | | | | | **5.1** |

Five weakest: Website Journey 3.7 · Order Issues 3.9 · Cost Prices 4.2 · Order detail 4.8 · then a four-way tie at 4.9 (phone/tablet nav, Product editor, Store Settings, Catalogue Sync).

**What already works (keep it):** filter panel (170 ms fade + scale from .97), GlideSelect (180 ms open, `cubic-bezier(.23,1,.32,1)`), branched-menu fold (300 ms grid-rows) with line draw (400 ms) and marker glide (250 ms), dialog enter (200 ms) and exit (180 ms) with focus trap and focus return, `AnimatedList` row entrance (380 ms spring, 22 ms stagger capped at 6), overview skeleton shaped like the layout, ribbon draw (450 ms) and insights reveal (420 ms), KPI count-up on first load (360 ms cubic-out), stable-size button spinners with `aria-busy`. Reduced motion never hides a state; it only removes the movement.

## (b) Interaction inventory

Timings are measured (SUMMARY.md). "Pops" = appears or disappears with no animation. Strip links point to `strips/`.

| Screen | Interaction | Today (pops/animates + timing) | Evidence | Proposed behaviour | Priority |
|---|---|---|---|---|---|
| Auth | Sign-in page load | Card **animates** in `admin-auth-enter` 500 ms `cubic-bezier(.22,.75,.24,1)` | [a01](strips/a01-signin-load.jpg) | Keep; shorten to 320 ms token (500 ms is over the band) | P3 |
| Auth | Wrong password | Button lattice spinner, error line **pops** (CLS 0.038, form nudges); focus moves to the error | [a02](strips/a02-signin-wrong.jpg) | Reserve error slot (no shift); error fades/slides 160 ms; shake-free; keep focus logic | P2 |
| Auth | Sign-in success → workspace | Spinner, then full workspace loader, then overview; ~4 s until settled | [a03](strips/a03-signin-success.jpg) | Button morphs to a ✓ for 200 ms, then the card fades into the overview skeleton (no blank frame) | P2 |
| Auth | Forgot password submit | Spinner then confirmation **pops** (CLS 0.015) | [a05](strips/a05-forgot-submit.jpg) | Cross-fade form → "check your email" state, same card height | P3 |
| Auth | Set password / setup load | Set password animates the card; **setup has no enter animation** | [a06](strips/a06-setpassword-load.jpg) [a07](strips/a07-setup-load.jpg) | Same card entrance on setup | P3 |
| States | Route loader | Outgoing page hidden **instantly** (`[inert]{opacity:0}`), centred lattice "Opening page" shows for ~300 ms, then page | [s05](strips/s05-route-overview-orders.jpg) | See Route transition primitive: keep old page 120 ms, then route-shaped skeleton, cross-fade in | P1 |
| States | 404 / missing order / malformed id | Full document load; state card **pops**; no fade on the card | [s09](strips/s09-404.jpg) [s10](strips/s10-missing-order.jpg) [s11](strips/s11-bad-customer.jpg) | `admin-state` uses the shared enter (fade + 6 px, 200 ms) | P3 |
| Shell | Sidebar collapse / expand | Width + flex-basis **animate** 280 ms `ease`, but labels/brand/staff name **pop** via `display:none` at frame 0, leaving an empty wide column; main column reflows every frame (CLS 0.106 / 0.107; 0.083 at 1920) | [s01](strips/s01-sidebar-collapse.jpg) [s02](strips/s02-sidebar-expand.jpg) [w02](strips/w02-sidebar-collapse.jpg) | Labels fade out 100 ms *before* width moves; width 240 ms `--ease-out`; labels fade in after expand; avoid per-frame reflow of heavy content (see risks) | P1 |
| Shell | Branched menu fold / unfold | **Animates**: grid-rows 300 ms `cubic-bezier(.23,1,.32,1)`, chevron 300 ms, lines fade 200 ms | [s03](strips/s03-branch-fold.jpg) [s04](strips/s04-branch-unfold.jpg) | Keep; move durations to tokens (chevron uses plain `ease`, unify) | P3 |
| Shell | Active-item marker | Glides `top` 250 ms `ease`, reach line draws 400 ms | [s05](strips/s05-route-overview-orders.jpg) | Keep; 400 ms → 320 ms token | P3 |
| Shell | Collapsed rail navigation | Rail icon colour 180 ms; same route-loader pop | [s08](strips/s08-collapsed-route.jpg) | Add active-pill glide between rail icons (shared indicator) | P2 |
| Shell | Browser Back | Page fade 180 ms only (cached); rows re-animate | [s07](strips/s07-route-back.jpg) | Restore scroll and skip row re-entrance on Back (feels instant) | P2 |
| Phone nav | Navigation sheet open | Overlay fade 150 ms + panel `admin-enter` (opacity + 6 px) 200 ms — **not a slide from the edge** | [h02](strips/h02-menu-open.jpg) [t02](strips/t02-menu-open.jpg) | Phone sheet primitive: slide from bottom/left edge 280 ms, drag handle, swipe to dismiss | P1 |
| Phone nav | Branch fold inside sheet | Animates 300 ms; whole sheet content reflows (animated, CLS 0.19–0.25) | [h03](strips/h03-menu-branch-fold.jpg) | OK; cap sheet height change with `interpolate-size`/max-height so the sheet doesn't jump | P3 |
| Phone nav | Sheet → page | Sheet exits 180 ms, loader, page fades in | [h04](strips/h04-menu-navigate.jpg) | Close sheet and route skeleton cross-fade simultaneously | P2 |
| Phone nav | Bottom nav tab change | Active tab colour/background **pops**; route loader flash | [h05](strips/h05-bottomnav-orders.jpg) [h09](strips/h09-bottomnav-more.jpg) | Indicator glide (shared tab indicator), press scale .96 for 120 ms | P2 |
| Overview | Enter | Layout-shaped skeleton pulses (1.4 s ∞) → KPI cards arrive **one by one** (only revenue at 410 ms, rest by 706 ms; CLS 0.042); revenue counts up 360 ms; ribbon draws 450 ms; insights reveal 420 ms | [o01](strips/o01-overview-enter.jpg) [w01](strips/w01-overview-enter.jpg) | One skeleton per KPI card, each cross-fades to its content in place (no reflow), number tween on every card | P1 |
| Overview | Range change (7d → 30d) | KPI row collapses into a **different-shaped** placeholder for ~250 ms, then numbers swap **without tween** (6.0M → 24.4M); DOM swap 200–515 ms | [o02](strips/o02-range-30d.jpg) [o02b](strips/o02b-range-30d-real.jpg) | Keep cards mounted, dim to .6 while pending, tween old → new value 320 ms, ribbon morphs | P1 |
| Overview | Compare switch | Thumb 160 ms `ease-out`; deltas swap after placeholder | [o03](strips/o03-compare-toggle.jpg) | Deltas fade/slide in 160 ms | P2 |
| Overview | Custom range | Date form **pops** in, pushes content (CLS 0.043) | [o04](strips/o04-custom-range.jpg) | Popover (dropdown primitive) instead of in-flow insert | P2 |
| Overview | Trend metric switch | Chart redraws (`draw` 450 ms) but layout shifts (CLS 0.056) | [o05](strips/o05-trend-metric.jpg) | Segment indicator glide + morph between series, fixed chart height | P2 |
| Overview | Trend day keyboard explore | Bar highlight 120 ms opacity | [o06](strips/o06-trend-keyboard.jpg) | Keep; tooltip follows with 120 ms slide | P3 |
| Overview | Seller list metric / Show top 10 / Show all | Metric swap rows **pop** (DOM 912 ms); extra rows **pop** in (CLS 0.079) | [o07](strips/o07-sellers-metric.jpg) [o08](strips/o08-sellers-expand.jpg) [o09](strips/o09-show-all.jpg) | Animated list reorder (FLIP) + collapse primitive for "show more" | P2 |
| Overview | KPI hover | Border colour 200 ms | [o10](strips/o10-kpi-hover.jpg) | Keep | P3 |
| Orders list | Search | Rows filtered out **pop** away; remaining rows re-enter with 380 ms spring; count text swaps | [r01](strips/r01-search.jpg) [r02](strips/r02-search-clear.jpg) | Exits fade 120 ms, stayers FLIP up 200 ms, count tweens; no re-entrance for rows that stayed | P1 (via animated list) |
| Orders list | Filter panel open / close | **Animates** 170 ms opacity + scale(.97) `ease`; visibility delayed on close | [r03](strips/r03-filters-open.jpg) [r05](strips/r05-filters-close.jpg) | Keep; tokens; bottom sheet on phone | P3 |
| Orders list | Tick a filter | List swaps (31 rows out, re-enter spring); chip row appears | [r04](strips/r04-filter-choose.jpg) | As search; chips enter with scale-fade 160 ms | P2 |
| Orders list | Next page | All rows replaced; spring re-entrance; no scroll-to-top cue | [r06](strips/r06-next-page.jpg) | Short cross-fade of the list (120 ms), keep table height, scroll toolbar into view | P2 |
| Orders list | Row open | Route loader flash, then detail fades 180 ms | [r07](strips/r07-row-open.jpg) | Route transition primitive; optional shared-element (order number) | P2 |
| Orders list | Row hover | Background 180 ms | [r08](strips/r08-row-hover.jpg) | Keep | P3 |
| Order detail | Primary status action (Confirm / Start preparing / Send out) | Spinner in button (stable size), **focus drops to `<body>`** while busy and never returns; success toast appears ~100 ms **before** the steps/button update; for awaiting → confirmed the page still showed the old stage 1.3–4 s after the toast; steps bar and button label **pop** | [d02](strips/d02-primary-confirm.jpg) [d13](strips/d13-steps-change.jpg) [probe](results/probe-status.json) | Status-change primitive: keep busy until refreshed data lands, then step bar fills 240 ms, badge cross-fades, button label slides; toast after; focus to the new primary action | P1 |
| Order detail | Secondary action (Await confirmation) | Spinner; toast fades in 180 ms; list item spring | [d01](strips/d01-await-confirmation.jpg) | Same primitive | P1 |
| Order detail | Toast dismiss / auto-hide (6 s) | Toast **pops** out (no exit) | [d03](strips/d03-toast-dismiss.jpg) | Toast primitive with exit 160 ms | P1 |
| Order detail | Amend / Cancel / Delivery-failed / Payment sheets | **Animate**: overlay 150 ms, panel 200 ms `ease-out` (+6 px); exit 180 ms; focus to Close, returns to trigger | [d04](strips/d04-amend-open.jpg) [d05](strips/d05-amend-close.jpg) [d06](strips/d06-cancel-open.jpg) [d07](strips/d07-cancel-close.jpg) [d11](strips/d11-payment-open.jpg) [d12](strips/d12-failed-open.jpg) | Keep on desktop; phone = edge sheet; first focus on the first field, not Close | P2 |
| Order detail | Staff note: Add / Save | Editor **pops** in (no animation); Save spinner; saved message **pops**; focus lands on an `h2` | [d08](strips/d08-note-open.jpg) [d09](strips/d09-note-save.jpg) | Collapse primitive for the editor; button pending → ✓ morph; return focus to "Edit note" | P1 (collapse) |
| Order detail | Failure (offline) | Spinner, error notice fades 180 ms; focus to body | [d10](strips/d10-offline-failure.jpg) | Keep notice; focus the notice's Retry; button shakes-free "Try again" state | P2 |
| Order Issues | Resolve | Spinner, then the row **vanishes** (≤240 ms real), list jumps up (CLS 0.053), **no success message**, focus to `<body>` | [i02](strips/i02-resolve.jpg) | Row collapses + fades 200 ms, toast "Resolved · Undo", count tweens, focus to next row's Resolve | P1 |
| Order Issues | Enter | Standard route loader + fade | [i01](strips/i01-issues-enter.jpg) | Route primitive | P2 |
| Products | Search / filters / paging | As orders list (spring entrance, pops on exit) | [p01](strips/p01-search.jpg) | Animated list primitive | P2 |
| Products | Row → editor | Route loader, fade 180 ms | [p02](strips/p02-open-editor.jpg) | Route primitive | P2 |
| Product editor | Typing a price (dirty) | **No dirty indicator**; save happens on blur | [p03](strips/p03-edit-dirty.jpg) | "Unsaved" dot fades in next to the field; on blur SaveState morphs Saving → Saved | P2 |
| Product editor | Website switches | Thumb 150 ms; SaveState badge swaps; DOM settles at 3.2 s | [p05](strips/p05-toggle-featured.jpg) | Keep thumb; badge cross-fade; optimistic thumb + rollback animation on failure | P2 |
| Product editor | Receive / Count stock | Inline form **pops** in (CLS 0.026) | [p15](strips/p15-receive-stock.jpg) [p06](strips/p06-receive-open.jpg) | Collapse primitive | P1 (collapse) |
| Product editor | More details fold | No animation recorded | [p07](strips/p07-more-details.jpg) | Collapse primitive | P2 |
| Product editor | Photo upload | Button spinner (stable), new photo + green notice **pop** at ~480 ms; too-small file → warning **pops** (fade 180 ms) | [p12](strips/p12-photo-upload-ok.jpg) [p09](strips/p09-photo-upload.jpg) | Local preview immediately with progress ring, cross-fade to saved image 200 ms | P2 |
| Product editor | Photo remove | Instant swap to placeholder | [p13](strips/p13-photo-remove.jpg) | Fade-out 160 ms + undo toast | P2 |
| Cost editor | Save cost | Spinner, history row **pops** | [p08](strips/p08-cost-save.jpg) | Pending → ✓ morph; new history row enters | P2 |
| Cost Prices | Upload wrong CSV | Error **pops** instantly, no pending state (parsing is instant, ≤27 ms) | [c02](strips/c02-upload-bad.jpg) | Notice enter 180 ms; drop-zone shakes-free red border fade | P2 |
| Cost Prices | Upload valid CSV | Preview table + "Apply 1 changes" **pop** | [c03](strips/c03-upload-good.jpg) | Preview collapses open 240 ms, rows stagger in; Apply uses pending → ✓ | P2 |
| Inventory | Enter / search / filters / next | Spring row entrance; exits pop; filter panel 170 ms | [v01](strips/v01-inventory-enter.jpg) [v02](strips/v02-inventory-search.jpg) [v03](strips/v03-inventory-filters.jpg) [v04](strips/v04-inventory-next.jpg) | Animated list primitive; stock numbers tween after Receive | P2 |
| Customers | Enter / search | As lists | [u01](strips/u01-customers-enter.jpg) [u02](strips/u02-customers-search.jpg) | Animated list | P2 |
| Customers | Row → detail → back | Route loader each way; order history rows spring in | [u03](strips/u03-customer-open.jpg) [u04](strips/u04-customer-back.jpg) | Route primitive; Back restores scroll without re-entrance | P2 |
| More hub | Load | Full load; tiles static | [m01](strips/m01-more-hub.jpg) | Tiles fade-up stagger 20 ms (max 6), press scale | P3 |
| Delivery Zones | Add / Edit sheet | Sheet animates as above; focus trap OK | [m03](strips/m03-zone-add-open.jpg) [m04](strips/m04-zone-edit-open.jpg) [m05](strips/m05-zone-edit-close.jpg) | Phone edge sheet; saved zone row highlights 600 ms | P2 |
| Media | Enter / next page | Spring entrance, page swap pops | [m06](strips/m06-media-enter.jpg) [m07](strips/m07-media-next.jpg) | Animated list; image cross-fade on load (blur-up) | P3 |
| Settings | Save social links | **Disabled until a change, with no visible reason** (harness click timed out) | [m09](strips/m09-settings-save-social.jpg) | Show "No changes yet" hint; pending → ✓ morph when enabled | P2 |
| Settings | Choose logo | Preview **pops** in | [m10](strips/m10-logo-choose.jpg) | Preview cross-fade 200 ms; save → ✓ | P2 |
| Staff | Add someone sheet / role dropdown | Sheet animates; GlideSelect opens 180 ms `cubic-bezier(.23,1,.32,1)` (best dropdown in the admin) | [m12](strips/m12-staff-add-open.jpg) [m13](strips/m13-staff-role-open.jpg) | Reference implementation for the dropdown primitive | P3 |
| Catalogue Sync | Check first | Spinner, alert fades 180 ms | [m15](strips/m15-sync-check.jpg) [sw3](strips/sw3-sync-check.jpg) | Result card collapses open; counters tween | P2 |
| Catalogue Sync | English / Kiswahili segment | Selection **pops** (not the RubberSegment) | [m16](strips/m16-sync-language.jpg) | Use RubberSegment / shared indicator glide | P2 |
| Website | Toggle a section (draft) | Thumb + status "Unpublished changes" **pops**; settles 3.1 s | [m18](strips/m18-website-toggle.jpg) | Status pill cross-fade + colour tween; Publish button enables with a 160 ms emphasis | P2 |
| Website | Discard dialog + confirm | Dialog animates; fields **pop** back (CLS 0.038) | [m19](strips/m19-website-discard-dialog.jpg) [m20](strips/m20-website-discard-confirm.jpg) | Restored fields flash-highlight 400 ms; toast with exit | P2 |
| Activity | Enter / next page | Spring entrance; page swap pops | [m21](strips/m21-activity-enter.jpg) [m22](strips/m22-activity-next.jpg) | Animated list | P3 |
| Reports | Enter | Route loader, fade 180 ms; charts static | [m23](strips/m23-analytics-enter.jpg) | Chart draw-in primitive, number tween | P2 |
| Website Journey | Range buttons / Apply filters | **Full page reload** (`window.location.assign`, GET form): whole document re-renders (+1 572 nodes), no pending state on the button | [m25](strips/m25-journey-range.jpg) [m24](strips/m24-journey-enter.jpg) | Client navigation (`router.push`, `scroll:false`) like the overview, cards stay mounted and tween | P1 |
| Website Journey | Category / zone / source / device | **Native `<select>`** (OS dropdown, no motion) | [m26](strips/m26-journey-category.jpg) | GlideSelect | P1 (with the above) |
| Reduced motion | Overview, sidebar, route, filters, sheets, range | **Zero animations** in every strip (all transitions removed inside `.admin-workspace`, including colour/hover and the loader's lattice); state changes still visible instantly | [x01](strips/x01-overview-enter.jpg) [x02](strips/x02-sidebar-collapse.jpg) [x03](strips/x03-branch-fold.jpg) [x04](strips/x04-route.jpg) [x05](strips/x05-filters-open.jpg) [x06](strips/x06-sheet-open.jpg) [x07](strips/x07-sheet-close.jpg) [x08](strips/x08-range.jpg) | Keep ≤150 ms opacity cross-fades and colour changes; remove only movement/size/scale; loader shows a static or opacity-only pulse | P2 |
| SW spot check | Overview / filters / sync | Same motion as EN; longer SW labels fit (no extra shift measured) | [sw1](strips/sw1-overview.jpg) [sw2](strips/sw2-orders-filters.jpg) [sw3](strips/sw3-sync-check.jpg) | Use StableText-style width reservation for button labels that change | P3 |

## (c) Shared primitives (build once, reuse)

All durations come from tokens; every primitive has a reduced-motion rule that keeps the *state cue* (opacity or colour change ≤150 ms, or instant) and removes movement.

| # | Primitive | What moves · duration · easing | Reduced motion | Adopters |
|---|---|---|---|---|
| 1 | **Motion tokens** (`--m-instant:90ms; --m-fast:140ms; --m-base:200ms; --m-slow:280ms; --m-slower:320ms; --ease-out:cubic-bezier(.23,1,.32,1); --ease-in:cubic-bezier(.4,0,1,1); --ease-inout:cubic-bezier(.65,0,.35,1); --ease-spring: linear(…AnimatedList spring…)`) on `.admin-root` | n/a | `--m-*` stay; a `[data-reduced]`/media block maps movement keyframes to opacity-only | admin.css (replace the 28 literal durations), all `*.module.css`, auth.css |
| 2 | **Collapse / expand** (`<Collapse open>`) | `grid-template-rows 0fr↔1fr` + content opacity 0↔1; open `--m-slow` `--ease-out`, close `--m-base` `--ease-in`; content fade starts 40 ms later on open | Instant height, opacity 120 ms | StaffNoteEditor, ProductEditor Receive/Count + More details, RangePicker custom form, Operations "Show top 10/Show all", CostUpload preview, SyncResults, sidebar labels |
| 3 | **Animated list v2** (extends `ui/AnimatedList` behind `exit`/`reorder` props so the storefront is untouched) | Enter: today's 380 ms spring, stagger 22 ms (cap 6) *only for new keys*; Exit: opacity→0 + height collapse 200 ms `--ease-in` (keep node until done); Reorder/stay: FLIP translate 240 ms `--ease-out`; pagination: list cross-fade 120 ms | Enter/exit opacity 120 ms, no translate/FLIP | RecordList, OrdersBrowser, ProductsBrowser, CatalogueWorkspace (inventory/media), OrderIssues, StaffManager, ZonesManager, activity, SellerList, QueuePreview |
| 4 | **Skeleton → content cross-fade** (`<Swap loading skeleton>`) | Skeleton is the same box as the result (fixed min-height per card); content fades in 200 ms while skeleton fades out 140 ms, absolutely stacked, no reflow; skeleton pulse 1.4 s only after 300 ms of waiting | No pulse; 120 ms opacity | KpiCard, TrendPanel, DailyRibbon, Insights, JourneySummary, route `loading.tsx` files, AdminLoadingState |
| 5 | **Toast / save confirmation** (`useAdminToast`) | Enter: translateY(8px)+opacity, `--m-base` `--ease-out`; exit: opacity + translateY(4px) `--m-fast`; stack up to 3 with FLIP; timer pauses on hover/focus; optional Undo; `role=status` | Opacity only | OrderActions, ResolveIssue, ProductPhoto, Website publish/discard, LogoUploader, CostUpload, ZonesManager, StaffManager |
| 6 | **Button pending → success morph** (extend `Button`/`PrimaryAction`) | Press: scale .97 for 90 ms; pending: label fades to 0, spinner fades in (today's stable box); success: spinner → ✓ draw 200 ms, hold 600 ms, back to label 140 ms; failure: ✕ + red tint 400 ms; focus stays on the button (never `disabled` while focused — use `aria-disabled` + guard) | No scale; icon swap with opacity | ui.tsx (Button, PrimaryAction, Toggle), every form submit |
| 7 | **Number tween** (generalise `MetricNumber`) | rAF tween old → new value (not only first load), 320 ms cubic-out; tabular-nums keeps width; skip when the value is offscreen or the tab is hidden | Instant value | KpiCard, sales totals, nav counts (orders/issues badges), sync counters, inventory quantities, result counts |
| 8 | **Chart draw-in** | Line/area: clip-path inset 100%→0 over 320 ms `--ease-out` (today 450 ms); bars: scaleY from baseline 240 ms, stagger 15 ms; metric/range change morphs path (`d` interpolation) 240 ms instead of redraw | Fade 120 ms | DailyRibbon, TrendPanel, Insights, JourneySummary, analytics page |
| 9 | **Tab / segment indicator glide** | One absolutely positioned pill/underline per group, `transform` + width 240 ms `--ease-out` (RubberSegment already does this with springs) | Jump with 120 ms opacity | RangePicker, trend metric, seller metric, sync language, order tabs (`.admin-order-tabs`), bottom nav, collapsed rail |
| 10 | **Route transition** (in `AdminShell` + `NavigationFeedback`) | Outgoing page stays visible; after 120 ms of pending it dims to .5 (140 ms) and the *destination's* skeleton (per-route `loading.tsx`) cross-fades in; new page enters opacity + 6 px 200 ms; centred lattice only after 800 ms; Back/Forward = no entrance, restore scroll | Opacity cross-fade 120 ms | AdminShell.tsx, NavigationFeedback.tsx, AdminState.tsx, `app/(admin)/admin/**/loading.tsx` |
| 11 | **Dropdown / popover** (GlideSelect is the reference) | Scale .97→1 + opacity from the trigger's corner, `--m-fast` open / 120 ms close, `--ease-out`; focus first option; Escape returns focus | Opacity only | AdminToolbar panel (already close), RangePicker custom, journey selects, StaffManager role |
| 12 | **Phone sheet / drawer** (variant of `Sheet`) | <820 px: slides from bottom `translateY(100%)→0` 280 ms `--ease-out`, close 200 ms `--ease-in`; overlay 200 ms; drag handle + swipe-down to close (velocity >0.5 px/ms or >30 % height); navigation sheet slides from left; ≥820 px keeps today's centred dialog | Opacity only, no drag animation | ui.tsx Sheet (AdminShell nav, AmendSheet, Cancel/Failed/Payment, Zones, Staff, Website confirm), AdminToolbar panel on phones |
| 13 | **Order status transition** | Steps bar: newly done segment fills left→right 240 ms, current marker glides; status badge cross-fades colour 200 ms; "Next step" text + button label slide-swap (old up/out 120 ms, new in 160 ms); waits for refreshed data (no toast before the page agrees) | Instant swap, colour 120 ms | OrderActions, OrderDetail, `.admin-order-steps` CSS, orders list badge |

## (d) Proposed build areas (parallel, minimal shared-file overlap)

Rule for all areas: **only Area A edits `admin.css`**; others add rules in their own CSS module or a new CSS file, and use token CSS variables with literal fallbacks (`var(--m-base, 200ms)`) so they don't wait for A to merge.

| Area | Owns (files) | Done when |
|---|---|---|
| **A. Motion foundation** | `src/app/(admin)/admin/admin.css` (tokens block, reduced-motion block, replace literal durations), new `src/components/admin/motion/{Collapse.tsx, Presence.ts, NumberTween.tsx, index.ts}`, `overview/DashboardMotion.tsx` (moves into NumberTween) | Tokens exist and are used by all of admin.css; reduced-motion rule keeps opacity/colour ≤150 ms; Collapse + NumberTween with unit tests; strip shows the 13 primitives' specs in a demo route or test |
| **B. Shell & navigation** | `AdminShell.tsx`, `BranchedMenu.tsx`, `ui/NavigationFeedback.tsx` (admin-scoped option only), `AdminState.tsx` (loading part), all `app/(admin)/admin/**/loading.tsx`, `error.tsx`, `not-found.tsx`, new `shell.css` | Sidebar labels fade before width moves; route change never shows a blank frame (strip s05 shows the old page or a route-shaped skeleton in every frame); Back restores scroll without re-entrance; bottom nav + rail indicator glides; nav sheet slides from the edge |
| **C. Overlays & feedback** | `ui.tsx` (Sheet phone variant, Button/PrimaryAction morph, SaveState, Toggle), new `motion/Toast.tsx` + `useAdminToast`, `AdminState.tsx` (AdminNotice only — coordinate with B by section) | Phone sheets slide + swipe; toasts enter/exit and stack; buttons do pending → ✓ / ✕ and keep focus (no `<body>` focus in any strip); all existing sheet tests still pass |
| **D. Orders flow** | `orders/OrderActions.tsx`, `OrderDetail.tsx`, `StaffNoteEditor.tsx`, `ResolveIssue.tsx`, `OrderIssues.tsx`, `AmendSheet.tsx`, new `orders/orders.css` (steps) | Status change: toast only after refreshed data, steps fill, label swap, focus on new primary action (probe shows step change ≤ toast time); Resolve: row exits + Undo toast + count tween; note editor uses Collapse |
| **E. Lists & toolbar** | `ui/AnimatedList.tsx` (new opt-in `exit`/`reorder` props only), `toolbar/{AdminToolbar.tsx, .module.css, RecordList.tsx, useAdminList.ts}`, `OrdersBrowser.tsx`, `ProductsBrowser.tsx`, `CatalogueWorkspace.tsx`, `StaffManager.tsx` list part | Search/filter/paging: no row pops out (exit 200 ms), stayers FLIP, result count tweens, toolbar panel becomes a sheet on phones; storefront lists unchanged (their tests pass) |
| **F. Overview & analytics** | `AdminOverview.tsx`, `overview/*` (KpiCard, RangePicker, TrendPanel, DailyRibbon, QueuePreview, SellerList, Insights, Operations, DashboardCard, JourneySummary + their modules), `more/analytics/**` pages | Range change keeps cards mounted and tweens numbers on every change; KPI skeletons per card (CLS < 0.01 in o01/o02); charts morph instead of redraw; Journey uses client navigation + GlideSelect (no document reload in m25) |
| **G. Forms, settings & auth** | `products/{ProductEditor, EditorParts, ProductPhoto, CostUpload, CostEditor}.tsx` + `productEditor.module.css`, `settings/*`, `zones/*`, `sync/*`, `website/*`, `app/(admin)/admin/{AuthPanel.tsx, auth.css, sign-in, forgot-password, set-password, setup}` | Dirty/saving/saved states animate; photo preview cross-fades with progress; CSV preview opens with Collapse; sync language uses RubberSegment; auth card 320 ms and error slot reserved (no shift) |

Suggested order: A first (½ day) but not blocking; B–G in parallel; D depends on C's Toast and Button morph API — agree the API names on day one (`useAdminToast().show({ tone, message, undo })`, `<Button state="idle|pending|success|error">`).

## (e) Risks

* **Low-end phones.** The full-screen `PatternWaves` canvas already runs a rAF loop behind every page; adding layout-animating transitions (sidebar `width`, `grid-template-rows`, height collapses) on top makes each frame re-lay-out the whole table/card grid. Mitigations: animate `transform`/`opacity` only where content is large; for height collapses cap to small regions; pause PatternWaves while any transition runs or on `(pointer:coarse)`; keep stagger caps (≤6 items); use `content-visibility:auto` on long lists; test on a throttled 4× CPU profile with these strips (`slow: 1`).
* **Staff speed.** Staff do the same action dozens of times a day. Nothing may delay input: no animation longer than 320 ms, no entrance replay on Back or on rows that didn't change, actions are clickable during exit animations, and success must never wait on an animation. Toasts must not cover the next primary action on phones (today it sits above the bottom nav; keep that).
* **Reduced motion.** Today's rule (`.admin-workspace * { transition:none }`) is all-or-nothing: it also removes hover/colour feedback and stops the loader's pulse, so "pending" is only shown by text. The new policy must keep opacity/colour cues and must be tested in every strip group (`reduced`), and storefront `useShowroomMotion` overrides must not leak into admin.
* **Accessibility.** Async buttons currently lose focus to `<body>` (order actions, resolve, offline failure). Morphing buttons must not set `disabled` while focused; exiting rows must move focus to a neighbour first; toasts need `role=status` and must not steal focus; animated lists must still announce result counts.
* **Test fragility.** Exit animations keep removed nodes in the DOM for ~200 ms, so Playwright/Vitest assertions that expect immediate removal (`toHaveCount`, `not.toBeVisible`) will flake. Give animated nodes `aria-hidden` + `inert` + `data-exiting` at exit start and assert on those; run e2e with `reducedMotion: "reduce"` by default and keep a separate motion suite (this harness) that runs at `slow: 0.25`. The existing `capture.mjs` for ADM-WEBSITE asserts on immediate text — re-run it after D/G.
* **Shared storefront components.** `AnimatedList`, `NavigationFeedback`, `RubberSegment`, `GlideSelect` are also used by the storefront; changes must be opt-in props so the approved storefront motion is unchanged.
* **Data staleness.** The awaiting → confirmed refresh took 1.3 s to 4 s+ locally; any optimistic UI must roll back visibly on failure and must not show "updated" before the server agrees.
