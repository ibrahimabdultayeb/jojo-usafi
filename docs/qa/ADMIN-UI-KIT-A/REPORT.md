# ADMIN-UI W2-KIT-A — first shared admin kit pieces

Built from `docs/design/REACTBITS-ADMIN-CATALOGUE.md` on `setup/granular-workspace-2026-12-09` (merged at `029ef762`). **No existing page changed.** Nothing pushed or deployed. Local Supabase only (`127.0.0.1:54321`), signed in as the disposable local Owner `proof.owner@example.test`; its password was unchanged and still worked.

## What was built (all in `src/components/admin/kit/`)

| File | What it is |
|---|---|
| `kit.css` | The visual direction as `--kit-*` tokens under `.admin-kit`, built only on the existing `--admin-*` colour tokens and the admin motion tokens (none of their values changed): surfaces `#121417` / `#181b1f`, 1 px hairlines at 9 % white, 12 px radius, KPI figures 28–34 px in tabular numerals, 16–20 px card padding, 24 px grid gap, 44 px targets (48 px on phones). Utilities: `.kit-card`, `.kit-grid`, `.kit-figure`, `.kit-label`, `.kit-foot`, `.kit-sr`. |
| `Counter.tsx` + `counter-slots.ts` | Odometer number in tabular digits. Each digit is a 0–9 strip moved by **one CSS transform**; tabular digits share a width, so **nothing is measured**. A screen-reader copy always holds the final value; the moving digits are hidden from it. A re-render with the same value writes the same transform, so nothing re-runs. Reduced motion (or `animate={false}`) shows the value at once. `null` shows "—" with a spoken `emptyLabel`. |
| `StatTile.tsx` + `stat.ts` | KPI card with fixed slots: label (+ optional info hint), value (Counter, optional unit such as "TSh"), change badge (up/down/flat, good/bad colour, `invert` for "rise is bad"; arrow and words, never colour alone), optional sparkline slot, one-line footnote. Rows use **CSS subgrid**, so every tile's label, value, badge and footnote line up and tiles in a row are equal height; flex fallback without subgrid. Loading shows skeleton bars in the same slots (no shift). Shell: the Spotlight Card edge light, mouse/pen only, **one position read per hover**, off on touch and with reduced motion. |
| `StatusMark.tsx` + `status.ts` | Status Mark glyph (idle / ring / arc / tick / error) drawn with the original geometry and paths, but switched by **CSS states** (no frame loop). An arc with a number holds still; without one it spins (not under reduced motion). The glyph is `aria-hidden`; **StatusChip** pairs it with text in five tones (neutral, info, warning, danger, success). |
| `SquishSwitch.tsx` + `switch-state.ts` | Squish Switch as a real `<button role="switch" aria-checked>`. Visible label wired with `aria-labelledby` (clicking it toggles too); optional description. 46 × 28 track in a 44 px target, 48 px on phones. Space/Enter toggle (the browser's follow-up click is ignored, so a press never double-toggles). **Disabled** uses the real attribute; **pending** keeps focus (`aria-disabled` + `aria-busy`, spinner on the thumb, spoken `pendingLabel`) and ignores presses. Drag-to-flip and the stretch/squash spring are kept; reduced motion snaps. |
| `index.ts` | Exports for builders. |
| `showcase/KitShowcase.tsx`, `showcase/kit-showcase.css` | The showcase content (below). |

Plus `src/app/(admin)/admin/kit/page.tsx`. **`/admin/kit`** is staff only, using the existing guard pattern (`currentStaff()`; signed-out visitors are redirected to sign-in, which the middleware also enforces). It is noindex (inherited from the admin layout and repeated on the page) and **not linked from any navigation**. It renders:
- the five "At a glance" tiles with the Overview data shape (Revenue collected, Completed orders, Average order value, Sessions, Purchase conversion), switchable between 7 and 30 days, plus a "re-render, same values" button;
- every tile state: loading, no data "—", a long Swahili label and footnote, up, down, inverted, flat;
- the Counter on its own;
- all chip tones and all glyphs (including a 40 % arc, a long Swahili chip and a live status cycle);
- switches: on, off, disabled off/on, always-pending, simulated 1.2 s saves, and a Swahili label.

A clearly marked comment slot waits for `FeedbackShowcase` (W2-KIT-B); it is **not imported**.

All visible text comes in through props. The kit adds no dictionary keys; the showcase's sample copy lives only in the showcase file.

## Checks (`check.mjs`, results in `results.json`): all pass

On the production build (`next start -p 3013`), signed in as the local Owner:

- **Guard:** signed-out → `/admin/sign-in?next=%2Fadmin%2Fkit`. The robots meta is `noindex, nofollow`. There are 0 links to `/admin/kit`.
- **Counter:**
  - An equal-value re-render starts **0** animations, checked twice.
  - A value change rolls 14 digit strips, which settle on "TSh 24.4M" (screen-reader text) and then stop.
  - **0** layout reads (`getBoundingClientRect`, counted page-wide) during the 7 → 30 day change.
  - Reduced motion: the new value is there at once with nothing rolling.
- **Tiles:**
  - Equal heights per visual row: 5 × 209 px in one row at 1440; state tiles 5 × 248 then 2 × 189.
  - At 390 the tiles stack full width (354 px), with no horizontal overflow.
  - The info hint opens and closes with Escape.
- **Switch:**
  - Space starts a save (aria-busy) and keeps focus.
  - A second Space while pending is ignored, so there's exactly one toggle; Enter toggles back.
  - The disabled switch ignores clicks.
  - The always-pending switch is focusable, has no native `disabled`, and presses are ignored.
  - Its accessible name is the visible label.
  - Target size: 50 × 44 at 1440 and 50 × 48 at 390.
- **Chips:** text contrast neutral 9.76, info 6.73, warning 8.89, danger 8.01, success 9.13 (all ≥ 4.5:1). The glyph is `aria-hidden` on every chip.
- **Five project checks:** `npx tsc --noEmit` ✓ · `npx eslint src --quiet` ✓ · `npm run i18n:check` ✓ (915 keys, EN and SW in sync) · `npm test` ✓ (110 files, including 21 new kit tests) · `npm run build` ✓ (`/admin/kit` 8.6 kB).

### Unit tests (`*.test.ts` next to the components)
The test runner here only loads `.ts` files in Node (no DOM, no TSX transform). So each component draws exactly what a pure view-model returns (`counterView`, `switchAttributes`, `switchKeyAction`, `changeTone`, `arcFor`), and the tests check those:
- Counter: final value, empty, formatter, reduced motion (the "still" flag plus the CSS rule), no re-animation on an equal value (identical view, no changed slots), right-keyed digits, no layout-reading code.
- Switch: Space/Enter/other keys, disabled and pending ignore presses, Escape cancels a drag, `role="switch"` and `aria-checked`, the pending/disabled attributes, the labelled-by wiring and target CSS.
- Plus StatTile and Status rules.

The real-DOM behaviour is covered by the browser checks above.

## Screenshots (full page; the ambient background is hidden for clarity)
| Width | Motion on | Reduced motion |
|---|---|---|
| 390 × 844 (touch) | [kit-390.jpg](kit-390.jpg) | [kit-390-reduced.jpg](kit-390-reduced.jpg) |
| 1440 × 900 | [kit-1440.jpg](kit-1440.jpg) | [kit-1440-reduced.jpg](kit-1440-reduced.jpg) |
| 2560 × 1440 | [kit-2560.jpg](kit-2560.jpg) | [kit-2560-reduced.jpg](kit-2560-reduced.jpg) |

All six are under 150 KB (largest 111 KB). In full-page captures the sticky sidebar draws without its labels. That's a capture artifact: a normal viewport shot of the sidebar is identical on `/admin` (which doesn't load the kit) and `/admin/kit`, labels included. The kit's selectors are all `kit-*` / `.admin-kit`, and its CSS isn't loaded on other admin pages.

## Notice lines to add to `THIRD_PARTY_NOTICES.md` (not edited here)

Replace the React Bits heading line with:

```
## React Bits — Lattice Loader, Logo Loop, Branched Menu, Glide Select, Rubber Segment, Animated List, Star Border, Magic Bento, Activity Ribbon, Context Meter, Pattern Waves, Counter, Spotlight Card, Status Mark and Squish Switch
```

and add these links to the list under it:

```
- https://reactbits.dev/components/counter
- https://reactbits.dev/components/spotlight-card
- https://reactbits.dev/micro/status-mark
- https://reactbits.dev/micro/squish-switch
```

and this sentence after the Pattern Waves paragraph:

```
The admin kit (src/components/admin/kit) adapts Counter, Spotlight Card, Status Mark and Squish Switch from the saved React Bits sources: Counter rolls tabular digit strips with CSS and never measures layout; the Spotlight Card edge light (used by StatTile) tracks the pointer on the card only and is off on touch and with reduced motion; Status Mark's states are drawn with CSS; Squish Switch keeps its spring thumb inside an accessible role="switch" button with disabled and pending states.
```

## Notes for the people wiring this in
- Wrap a page or section in `className="admin-kit"` to get the tokens. Pass EN/SW strings from the dictionaries, including `emptyLabel`, `srLabel`, `hintLabel`, `pendingLabel` and `loadingLabel`.
- Money figures: `format={n => formatTsh(n, "headline")}` with `prefix="TSh"`, as Overview does today.
- Where only some tiles in a row have a change badge or sparkline, the others keep that row as aligned space. That's deliberate: it keeps every footnote on one line across the row instead of leaving an empty bottom.
- In five-across rows a long figure such as "TSh 279,797" uses the 28 px floor. At the narrowest tile widths the unit may wrap above the number; it is never truncated.
- `FeedbackShowcase` slot: `src/components/admin/kit/showcase/KitShowcase.tsx`, marked "SLOT (W2-KIT-B)".
