# Design

These requirements come from the user's later Jojo Usafi directions and supersede
older instructions to copy the EcoPlus corporate website. See [[STATE]] for the
latest implemented checkpoint; reproduce each reported issue before fixing it.

**Anything that moves, opens, loads or responds to a tap: read [[ANIMATIONS]] first** and use the
approved animation listed there, in the real site and in mockups.

## Common standards

- Owner rule (2026-12-22) — The page behind any modal pop-up must never scroll while it is open.
- This is a final product, not a demo. Use a restrained, consistent design system:
  readable hierarchy, deliberate spacing, aligned icons/labels and complete states.
- Mobile first, including staff who are not technical. Large obvious actions;
  readable customer names, phone details, order totals and product information.
  Do not truncate important business information to make a desktop table fit.
- Responsive through ultrawide. Backgrounds may fill the viewport, while content
  keeps an intentional centred maximum width. Never stretch the navigation and
  hero text to opposite screen edges just to fill a wide screen.
- Reserve scrollbar space consistently so filters, dialogs and long/short pages
  do not move content sideways. Keep keyboard focus and scroll restoration usable.
- Smooth, brief motion should explain a transition. Respect reduced motion; no
  fake loading delays or animation that blocks an already completed action.

## Storefront

- Retain the approved blue architectural hero composition. Background image has
  no product containers baked into it; real product cutouts are separate layers.
  Check both background cropping and product/pedestal alignment at each width.
- Product images stay contained within their image region and never cover text,
  prices or controls. Keep navbar hover, active and focus states consistent.
- 2026-12-22 owner: never use the Star Border effect (a glowing light or star travelling
  around a button's edge) anywhere. Removed from the hero button.
- 2026-12-23 owner: storefront money is written **TZS**, never "TSh".
- 2026-12-23 owner: category tiles carry no product photo; use the Shop By Need background
  patterns and the arrow-swap hover. The arrow plays once, slowly and smoothly. No large white
  arrow circles on the phone hero.
- 2026-12-24 owner: the category hover starts from anywhere on the card, but only one card may
  ever be animating. Moving on stops the last one at once. Replaces the small hover area there.
- 2026-12-24 owner: hero "View Product" labels open towards the left only. The arrow stays put.
- 2026-12-24 owner: product photos are always centred on the card, with or without a stock tag.
- 2026-12-24 owner: phones offer 1 or 2 products per row. The 3-per-row choice is removed.
- 2026-12-24 owner: a visible scrollbar must never blink out and back when a menu, the cart or a
  dropdown opens. The page's bar stays and the page is held still. Short lists never flash a bar
  while opening. Check with docs/qa/SCROLLBAR/check.mjs, with classic scrollbars switched on.
- 2026-12-24 owner: laptop buttons and prices use the new look too: Jojo blue main buttons and
  Archivo 800 prices with a small TZS.
- 2026-12-23 owner APPROVED the mobile redesign (docs/design/mobile-redesign/, Home version A).
  The new Shop page, with paging, products per row and one card per product, is for every width
  including laptops; 12 per page on phones and tablets, 24 on laptops. Desktop Home stays as it
  is. Values live in src/app/shop-tokens.css.
- 2026-12-23 owner, product cards: nothing may cover the product photo. The quantity control sits
  below the price and spans the card's width. Pack size and price share one row, the name is
  small, TZS is tiny and close to the amount, and cards are as short as possible.
- 2026-12-23 owner: category tiles must look as bright as the desktop Shop By Need slides: the
  same blue gradient, each category's accent colour, its soft glow and clear illustration
  (reference: docs/design/mobile-redesign/review/owner-patterns/).
- 2026-12-23 owner: the menu and cart drawer on phones animate like the desktop side drawer.
- 2026-12-23 owner: the shop shows a page range (e.g. 1–12 of 84), a per-page choice, a grid
  density choice and a page switcher, all animated.
- Brand logos loop continuously on a single clipped track with no visible
  scrollbar; pause on hover. The user rejected a separate playback control.
  Respect reduced motion rather than forcing motion for those users.
- Remove the standalone EcoPlus corporate logo in the brand strip, preserving
  the individual product-brand logos. Jojo Usafi is the storefront identity.
- Cart drawer enters and leaves smoothly, manages focus and Escape, and restores
  scrolling without shifting the rest of the page.

## Admin and authentication

- 2026-12-20: the owner approved the redesigned admin LAYOUT
  (docs/design/admin-mockups/) but finds the dark theme "too dark - we need something
  lighter, brighter". This replaces the old "dark navy workspace" direction. Keep blue
  accents, and still avoid washed-out white panels, weak text contrast, cramped data and
  isolated CSS fixes. Colours come only from tokens. The chosen option is recorded in
  docs/design/admin-mockups/themes.md once picked.
- 2026-12-20: CHOSEN theme = **B · Navy rail**: light working area (page #F3F6FA, white
  cards, navy text, Jojo blue accent) framed by a deep brand-navy sidebar; navy top bar
  on phones. Token values live in docs/design/admin-mockups/themes.md.
- Admin icons: the owner wants better icons than the hand-drawn set in ui/Icon.tsx. The
  admin uses **Hugeicons** (free set, MIT; the set React Bits components use) via a
  meaning-named AdminIcon. Storefront icons are unchanged unless the owner asks.
- 2026-12-20 owner feedback on the live admin:
  - Currency in the admin is written **TZS** (capitals), never "TSh". Storefront undecided.
  - Admin lists use React Bits [Animated List](https://reactbits.dev/components/animated-list) with its full
    effect (scale/fade in on scroll, gradient edges, arrow-key selection) via the shared
    src/components/ui/AnimatedList.tsx.
  - Be keen on alignment: icons, labels and numbers optically centred; big number + small text share a
    baseline; tabular numbers in columns.
  - Charts: dots must sit exactly on their values and line up with their bars/days. No curve smoothing and
    no decorative overlays that don't match the data.
- 2026-12-21 owner feedback: collapsing or expanding the admin sidebar must move things ONLY sideways.
  Every icon, the toggle and the avatar keep the same vertical position in both states and during the
  animation. Section headings keep their height (fade the text, never remove the row), and row pitch is
  identical in both states. Generally: any toggle, collapse or state change must not make unrelated
  content jump. Check positions frame by frame, not only the end states.
- 2026-12-22 owner: the admin felt overwhelming because the type was "too bulky, numbers and text don't go well".
  After a four-way comparison on real screens (docs/design/admin-fonts/index.html) the owner CHOSE **Plus Jakarta Sans**
  (SIL OFL 1.1, self-hosted) as the ONE admin font for headings, labels, body and figures; Archivo and Manrope leave the
  admin. Weights: 600 max (big figures, page titles, card headings), 500 labels/buttons, 400 body. Tabular figures on all
  numbers, amounts and dates; letter-spacing on large figures about -0.01em. Never hardcode a font-family or a weight above
  600 in admin CSS. The storefront keeps its own fonts unless the owner asks.
- Every admin filter or segmented choice uses React Bits
  [Rubber Segment](https://reactbits.dev/micro/rubber-segment) (already adapted at
  src/components/ui/RubberSegment.tsx). Dropdowns stay dropdowns.
- Charts must look intentional and work: every colour and mark has a stated meaning,
  with working metric/range/compare controls and hover, tap and keyboard readouts
  (docs/design/admin-mockups/charts.md).
- 2026-12-20, owner rejected the first chart prototype: when ANY filter changes (range,
  metric, compare, selected day) everything must animate - bars morph, axes glide,
  numbers roll, rows slide. Nothing may pop in from nowhere. Under reduced motion use
  quick crossfades, never instant swaps.
- The date range selector is React Bits [Trim Range](https://reactbits.dev/micro/trim-range)
  (drag handles over a strip of daily bars), ALWAYS visible with the dates written out.
  No pop-up or on-demand custom date editor.
- Login uses the Jojo Usafi inner wordmark/swoosh motif; remove the globe motif.
- Sidebar supports collapse/expand and a sufficiently wide expanded state. Keep
  the staff member's name readable. Use clear grouped/branched navigation.
- Page loaders: cardless, centred in the available workspace; full viewport for
  signed-out routes. Do not accidentally centre relative to a tiny content card.
- Button loaders: centred within the button, with stable dimensions, retained
  accessible name and duplicate-submit protection. Show progress only while work
  is pending, then a clear result or useful recovery path.
- Empty result cards fill the space below page controls. Distinguish first-use
  empty, filtered-empty, unavailable, forbidden and missing pages.
- Orders need readable information and comfortably sized View order/next-action
  buttons. Inventory needs product photos and visible stock context.
- Failed saves preserve input and focus; failures offer a retry. Navigation,
  dropdowns, filter changes, lists and drawers enter/leave smoothly.

## Requested component references

Adapt these to the existing architecture and accessibility requirements; inspect
the current implementation before installing a second copy or dependency.

- [Lattice loader](https://reactbits.dev/micro/lattice-loader)
- [Logo loop](https://reactbits.dev/animations/logo-loop)
- [Branched menu](https://reactbits.dev/micro/branched-menu)
- [Glide select](https://reactbits.dev/c/micro/glide-select)
- [Rubber segment](https://reactbits.dev/c/micro/rubber-segment)
- [Animated list](https://reactbits.dev/c/components/animated-list)
- [Trim range](https://reactbits.dev/micro/trim-range) - Overview date range selector

## Acceptance evidence

Use actual viewport widths for fresh responsive checks. For affected routes check
390/430 (phones), 768/1024 (tablet), 1440/1920 (desktop), 3440 (ultrawide), expanded
and collapsed navigation, relevant EN/SW text, keyboard access and reduced motion.
Capture meaningful before/after screenshots. A still image does not prove motion:
verify changing positions over time, hover pause/resume, or transition behaviour.
Report observed problems and evidence; do not keep increasing a subjective rating
until it sounds good. See [[WORKFLOW]] for handoffs and release boundaries.
