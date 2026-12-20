# ADM-MOTION-E — Admin lists & toolbar motion

Branch `granular/jojo-design-critic-a108f3`, merged `setup/granular-workspace-2026-12-09` at `89a44848`. Not pushed, not deployed. Local Supabase only (`Use-LocalSupabase.ps1` → `http://127.0.0.1:54321`).

## What changed (my files only)

| File | Change |
|---|---|
| `toolbar/AdminToolbar.tsx` | Below 820 px the filter panel is the shared A2 **Sheet** (slides up, swipe-down, focus trap); ≥820 px keeps today's 170 ms fade + scale panel unchanged. Sort choice uses **GlideIndicator** on every list (was Orders only). Active filter chips enter/leave with **Appear** (a removed chip stays for its 160 ms exit, in place); the chip row itself appears/leaves with Appear. |
| `toolbar/AdminToolbar.module.css` | Sheet body re-uses the toolbar root styles (`.sheetBody`); `.chips button:last-child` → `.chips button.clearChip` (same specificity, needed because each chip now has its own wrapper). |
| `toolbar/lists-motion.css` (new) | Re-creates the original row separators on the same boxes now that A2's keyed list owns each `li`/`tr`; empty-state wrapper keeps "fill the space"; badge colour cross-fade (`--admin-dur-base`, `--admin-ease-out`); inline "no matches" fade. |
| `toolbar/RecordList.tsx` | Customers + Activity use the keyed AnimatedList (`exit`, `reorder`, `setKey` = page) and **CountTo**. The `issue` branch (Order Issues, area D) is byte-for-byte unchanged. |
| `orders/OrdersBrowser.tsx` | Table rows and phone cards: keyed list with exit/reorder/page cross-fade; CountTo; empty state fades in (Appear); status badge colour cross-fade via CSS. |
| `products/ProductsBrowser.tsx`, `CatalogueWorkspace.tsx` (Inventory, Media) | Same keyed list, CountTo, empty fade-in. |
| `staff/StaffManager.tsx` | Active and switched-off lists are keyed lists (a person switched off folds out of one and enters the other). "Switch off / back on" uses Button `state` busy → done/failed; role and switch results go to **useAdminToast** (errors persist with **Try Again**); the notice that used to pop in above the list is gone. Invite errors still show inside the sheet. Active count uses CountTo. |
| `more/activity/page.tsx` | Rows hand their *contents* to the list (the list now owns the `li`); same classes via `rowClassName`. |

Unchanged by rule: `ui.tsx`, `admin.css`, `AdminShell.tsx`, `motion/*`, `ui/AnimatedList.tsx`, overview, order detail/issues, product editor, settings/zones, storefront. No data, filter-logic or permission change. No new dependency, no artificial delay. Search debounce unchanged (180 ms). No new copy keys were needed (the Sheet title reuses "Filters and sorting" / "Vichujio na mpangilio").

Customer detail (`customers/[id]`) was **not changed**: it has no search/filter/paging, and its only motion need is the route transition (area B). Its R0 score stands.

## Verification

### Five checks — all pass
`npx tsc --noEmit` 0 · `npx eslint src --quiet` 0 · `npm run i18n:check` passed (899 keys, en+sw in sync) · `npm test --silent` **1043/1043** (includes the storefront list/AnimatedList tests) · `npm run build` 0.

### Settled parity — 41 / 42 pixel-identical, 1 explained by live data
The shared local database is changing underneath (another session was confirming demo orders while I worked — seen directly: the same card read "Awaiting confirmation" then "Confirmed"). A sequential before/after capture is therefore not a fair test. So `parity.mjs pair` serves the **old code** (my files checked out at `89a44848`, built) on :3006 and the **new code** on :3007 at the same time, and shoots each screen on both servers back to back. Browser clock fixed; the ambient PatternWaves canvas hidden on both sides; full-page; any channel Δ > 8 counts.

| | Orders | Products | Inventory | Media | Customers | Staff | Activity |
|---|---|---|---|---|---|---|---|
| 1440×900 ×3 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 |
| 390×844 ×3 | 0 · 0 · **5311** | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 |

The one non-zero (repeat 3, phone Orders, one card) is an order whose stage changed between the two shots ("Awaiting confirmation" → "Confirmed", button "Confirm order" → "Start preparing"); the other two repeats of the same screen are 0. Baseline noise of the old build against itself: 0 on all 14 screens. Results: `parity-main{1,2,3}-vs-e{1,2,3}.json`.

### Frame strips — 38 JPGs in `strips/` (all ≤ 76 KB)
Harness: my R0 `strip.mjs` (CSS/WAAPI clock slowed to 0.25× via CDP; frames at 0/60/120/200/400 ms animation time + settled). `strips.mjs` drives: search typing, filter panel/sheet open, filter change, sort switch, panel close, chip remove, next page, empty result, rows returning, staff role change — at 1440×900 and 390×844, reduced motion off and on. Every animation's name/duration/easing, DOM change timing, layout shift and focus is in [`MEASUREMENTS.md`](MEASUREMENTS.md) (from `results.json`).

| Interaction | Measured (1440 / 390) | Reduced motion |
|---|---|---|
| Search typing [e01](strips/e01-search-typing-1440.jpg) [390](strips/e01-search-typing-390.jpg) | rows leave 200 ms `in`, stayers glide 240 ms `out`, new rows 380 ms spring; count tweens 400 ms; focus stays in the box | rows 120 ms fade, no travel [r](strips/e01-search-typing-1440-reduced.jpg) |
| Filter panel / phone Sheet [e02](strips/e02-filter-open-1440.jpg) [390](strips/e02-filter-open-390.jpg) | desktop 170 ms fade+scale (unchanged); phone Sheet slides up 300 ms `out`, overlay 200 ms, focus to Close | instant / fade [r](strips/e02-filter-open-390-reduced.jpg) |
| Filter change [e03](strips/e03-filter-change-1440.jpg) [390](strips/e03-filter-change-390.jpg) | chip row appears 200 ms `out`; rows as above; count tweens | fades [r](strips/e03-filter-change-1440-reduced.jpg) |
| Sort "tab" switch [e04](strips/e04-sort-switch-1440.jpg) [390](strips/e04-sort-switch-390.jpg) | GlideIndicator 300 ms `inout`; rows reorder by FLIP 240 ms | highlight jumps, rows fade [r](strips/e04-sort-switch-1440-reduced.jpg) |
| Panel close [e05](strips/e05-filter-close-1440.jpg) [390](strips/e05-filter-close-390.jpg) | 170 ms / Sheet exit 160 ms; focus back to the trigger | instant [r](strips/e05-filter-close-390-reduced.jpg) |
| Chip remove [e06](strips/e06-chip-remove-1440.jpg) [390](strips/e06-chip-remove-390.jpg) | chip fades out 160 ms `in` in place; focus to trigger | fade [r](strips/e06-chip-remove-1440-reduced.jpg) |
| Next page [e07](strips/e07-next-page-1440.jpg) [390](strips/e07-next-page-390.jpg) | old set fades 120 ms while the new set fades in 120 ms + row entrance | 120 ms fades [r](strips/e07-next-page-1440-reduced.jpg) |
| Empty result [e08](strips/e08-empty-result-1440.jpg) [390](strips/e08-empty-result-390.jpg) | empty state fades in 200 ms `out`, count tweens to 0; no flash | fade [r](strips/e08-empty-result-390-reduced.jpg) |
| Rows return [e09](strips/e09-empty-back-1440.jpg) [390](strips/e09-empty-back-390.jpg) | set fades in 120 ms, rows 380 ms spring with stagger | 120 ms fade [r](strips/e09-empty-back-1440-reduced.jpg) |
| Staff role change [e10](strips/e10-staff-role-1440.jpg) [390](strips/e10-staff-role-390.jpg) | select shows busy spinner; toast enters 200 ms `out` "Proof Manager is now Order staff"; focus stays on the select | (not repeated: one local write per run) |

**Typing never lags:** at most one main-thread task of 55–63 ms per 6-character burst (1440: 55; 390: 63; reduced: 59); the input keeps focus and value throughout; debounce unchanged. **Long lists:** every list is paged at 25 rows (Activity's 50 too), so no list ever animates more than 25 rows; layout (reorder) motion is A2-gated at ≤ 60 rows and off under reduced motion. **Back** keeps the scroll position (`useListPosition`, unchanged).

Harness note: the "settled" frame is taken while the clock is still slowed, so `settle` is 4 s; an earlier 1.2 s run showed rows still mid-entrance (tables looked empty) — re-checked in real time with a probe (all rows present, opacity 1, none stuck `data-exiting`) and re-shot.

## Scores (R0 rubric, 0–10)

C1 Continuity · C2 Feedback · C3 Loading · C4 Lists/filters · C5 Overlays · C6 Navigation · C7 Timing · C8 Stability · C9 Reduced motion & a11y · C10 Polish

| Screen | R0 | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 | C10 | **Now** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Orders list | 5.6 | 8 | 9 | 8 | 8 | 9 | 8 | 9 | 9 | 9 | 9 | **8.6** |
| Products list | 5.6 | 8 | 9 | 8 | 8 | 9 | 8 | 9 | 9 | 9 | 9 | **8.6** |
| Inventory | 5.6 | 8 | 9 | 8 | 8 | 9 | 8 | 9 | 9 | 9 | 9 | **8.6** |
| Media Library | 5.5 | 8 | 9 | 8 | 8 | 9 | 8 | 9 | 9 | 9 | 8 | **8.5** |
| Customers list | 5.6 | 8 | 9 | 8 | 8 | 9 | 8 | 9 | 9 | 9 | 8 | **8.5** |
| Team & Permissions | 5.7 | 8 | 9 | 8 | 8 | 9 | 8 | 9 | 9 | 9 | 9 | **8.6** |
| Activity Log | 5.5 | 8 | 9 | 8 | 8 | 9 | 8 | 9 | 9 | 8 | 8 | **8.4** |
| Customer detail (unchanged) | 5.5 | | | | | | | | | | | 5.5 |

**Target ≥ 9 is not met (8.4–8.6).** What holds each criterion back is in shared code I may not edit:
* **C1/C4 = 8:** A2's exit uses `AnimatePresence mode="popLayout"` + `scaleY` over 200 ms. The leaving row is lifted out of flow, so for ~200 ms it **overlaps** the rows that slid up (visible at frame 0 of e01/e03), instead of folding its height away over `--admin-dur-exit` (160 ms). Its stagger is 22 ms × first **6** rows, not the token 24 ms × first 12 (`staggerDelay` in `tokens.ts`). Going to an empty result unmounts the list in one step (the empty state fades in; rows don't fold out first).
* **C3/C6 = 8:** keyed rows are server-rendered with `opacity:0` until hydration and replay their entrance on every mount, including Back (AnimatePresence `initial`), and `CountTo` counts from 0 on mount.
* **C9 (Activity) = 8:** the keyed list only offers `ul`/`tbody`, so Activity changed from `<ol>` to `<ul>` (no visual change; a list is still announced), and keyed lists have no `aria-label` prop (I kept the names with a `display:contents` group wrapper on Orders cards / Inventory / Media).

## Primitive change requests (not made — owners A2/Lead)
1. **AnimatedList exit → height fold:** animate the leaving row's height (and opacity) to 0 over `--admin-dur-exit` with `--admin-ease-in`, in flow (no `popLayout`), so neighbours glide instead of being overlapped. Keep `data-exiting`/inert.
2. **AnimatedList stagger from tokens:** use `staggerDelay(i)` (24 ms, first 12).
3. **AnimatedList `label` prop and `as="ol"`.**
4. **AnimatedList `initial={false}` on first mount** (opt-in prop), so server-rendered rows are visible before hydration and Back doesn't replay entrances; animate only rows added after mount.
5. **CountTo `from="initial"`:** first render shows the value without counting from 0; and one text node (e.g. `aria-label` on the visual span) so `textContent` isn't "267267 of 267" — today any test or scraper reading the count's raw text sees the number twice (the accessible name is correct).
With 1 + 2 + 4 the list screens would score 9+ on the same evidence.

## Risks / notes
* **Test fragility:** during a 200 ms exit, removed rows are still in the DOM with `data-exiting` + `inert` + `aria-hidden` — filter them in DOM assertions. Count text: see change request 5. Strip/e2e runs at a slowed clock must wait for the slowed durations before asserting "settled".
* **Phone sheet focus:** the Sheet focuses its Close button first (A2 behaviour); arrows still move between choices inside it; Tab/Escape belong to the Sheet.
* **Performance:** ≤ 25 rows per page; transform/opacity only (plus A2's scaleY on exit); no per-keystroke animation beyond the list diff.
* **Shared DB drift:** other sessions write to the same local demo data; parity must be paired, as above.

## Reproduce
```
. ./scripts/dev/Use-LocalSupabase.ps1
node docs/qa/ADM-WEBSITE/seed-local-staff.mjs
npm run build; npx next start -p 3006
node docs/qa/ADM-MOTION-E/strips.mjs        # strips + results.json
node docs/qa/ADM-MOTION-E/summarize.mjs     # MEASUREMENTS.md
# parity: build old files (git checkout 89a44848 -- <my files>) on :3006 and this build copied
# into a scratch folder served with `npx next start <folder> -p 3007`, then:
node docs/qa/ADM-MOTION-E/parity.mjs pair 3; node docs/qa/ADM-MOTION-E/parity.mjs compare main1 e1
```
