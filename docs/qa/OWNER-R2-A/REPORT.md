# OWNER-R2-A — Featured shelf and Surfex back to pre-audit, plus a proper shelf scrollbar

Owner: "revert these sections to what it was before, the curated shelf, just update it so that it has a nice proper scroll bar."

Built on main `0e530ac` (the live site). Checked in real Chromium against `next start` on port 3005 (stopped by its own process id), local stack read-only.

## What changed

| Area | Change |
|---|---|
| Featured shelf ("A Curated Shelf.") | `FeaturedShelf.tsx` and its CSS restored to commit `cd16185`: an ordinary horizontal scroller with the previous/next buttons. The pinned horizontal scroll (item 26) is gone. |
| Shelf scrollbar (new) | `ShelfScrollbar.tsx` + CSS: native bar hidden on this shelf only; custom slim rounded track `#e8eef6` (10 px, 28 px hit area) with a 12 px pill thumb `#2b5fae` (hover `#244f93`, dragging darker), aligned to the shelf's content width. Thumb width = visible share (min 48 px). Mouse drag, click-on-track jump (centres the thumb there; instant under reduced motion), live sync with wheel / shift-wheel / trackpad / touch / arrow keys. Hidden when everything fits. `aria-hidden` (decorative); the shelf itself is focusable (`tabindex=0`, labelled "A Curated Shelf.") and scrolls with the arrow keys, with a visible focus ring. Scroll-snap is now touch-only (`pointer: coarse`) so it cannot fight the thumb. |
| Cards | Item 3 kept: hover and keyboard focus keep the soft blue glow, no lift. |
| Surfex ("See Surfex In Action.") | `SurfexStory.tsx` and its CSS restored to `cd16185`: two-column text + video, scroll-scrubbed only on wide screens, native controls elsewhere. Removed: expand/close button, text overlay, hold, `expandVideo`/`closeVideo` strings (EN+SW). |
| Kept from the audit | Title Case labels from main; item 28 (Three Moments removed); item 29 with the painted-track progress fix in `HomeMotion.tsx`; item 30; hero; Shop by Need (not touched). |
| Tests | `home-sections.test.ts` mocks the new scrollbar component. |

## Evidence (`frames/`, JPEG, all < 150 KB; `capture.mjs`, results JSON)

- `before-shelf-*` / `before-surfex-*` — the live site (`0e530ac`): pinned shelf, no scrollbar; pinned expanding Surfex.
- `after-shelf-<viewport>-{start,middle,end}` and `after-surfex-<viewport>-{start,middle,end}` — 390×844, 768×1024, 1440×900, 1920×1080 in EN; 390×844 and 1440×900 in SW.

## Verification

| Check | First | Recheck (fresh loads, EN+SW, all 4 viewports) |
|---|---|---|
| Shelf scrolls normally, not pinned, native bar hidden | PASS | PASS |
| Custom bar visible: 12 px thumb on 10 px track, exact colours, decorative for AT, shelf focusable | PASS | PASS |
| Thumb at left edge at start; in sync with scrollLeft after wheel scroll (±2 px); thumb width reflects visible share | PASS | PASS |
| Dragging the thumb to the right scrolls to the end, thumb touches the right edge | PASS | PASS |
| Clicking empty track jumps to the computed position | PASS | PASS |
| Arrow keys scroll the focused shelf and the bar follows | PASS | PASS |
| Card hover: glow, same position, `transform: none` | PASS | PASS |
| Surfex = pre-audit layout (two columns, 2 paragraphs, no overlay/expand; scrub only at ≥ 900×610, native controls below) | PASS | PASS |
| No horizontal page overflow; no console errors | PASS | PASS |

First check: 84 assertions. Recheck: 112 assertions. Before capture: 24 observations of the live version.

Standard checks: `tsc`, `eslint src --quiet`, `i18n:check`, `npm test` (100 files / 1023 tests), `npm run build` all pass.

## OWNER-R2-C — "Why Jojo" section removed

Owner: "please remove the why jojo section, we dont need it".

- **Removed:** `WhyJojo` markup (`Showroom.tsx`) and its use in `HomeView.tsx`; `.showroom-why*` / `.showroom-benefits*` CSS (incl. the mobile rule); `why`, `whyTitle`, `whyBody`, `benefits` copy in EN and SW (the product page's "Key Benefits" label is a separate dictionary key and is untouched); the "Why Jojo" switch in Website settings (`WebsiteSettings.tsx` + its test); the label-case guard entry; the test fixtures' expected `why` section.
- **Deliberately left:** the `show_trust` column, `showTrust` in the draft/publish key list (`website-draft.ts`), the publish RPC and migrations — saving and publishing a Website draft is unchanged (existing `website-draft` and `website-actions` tests still pass, including the 21-key SQL/TS match). No anchors pointed at the section.
- **Before/after** (`frames/why-before-*` = main, `frames/why-after-*`): at 390×844 and 1440×900, EN and SW, the section is gone and Surfex flows straight into How Ordering Works (gap 0, was 398–576 px of Why Jojo); no overflow, no console errors. 8 checks first pass, 8 on a fresh-load recheck.
- **Regression:** item 29 ordering progress (0% when the track appears, 100% when the section is fully in view) 50/50 checks, and the shelf/scrollbar/Surfex checks 112/112 on the same build.

## Notes
- With a mouse the shelf no longer snaps to cards (snap is touch-only); that is what makes dragging and track clicks land exactly where you put them.
- Surfex was compared with the audit's own "before" capture (`docs/qa/SF-HOME-A` before-frames) and by structural assertions, not by building a second tree.
