# Design

These requirements come from the user's later Jojo Usafi directions and supersede
older instructions to copy the EcoPlus corporate website. See [[STATE]] for the
latest implemented checkpoint; reproduce each reported issue before fixing it.

## Common standards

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
- Charts must look intentional and work: every colour and mark has a stated meaning,
  with working metric/range/compare controls and hover, tap and keyboard readouts
  (docs/design/admin-mockups/charts.md).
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

## Acceptance evidence

Use actual viewport widths for fresh responsive checks. For affected routes check
390/430 (phones), 768/1024 (tablet), 1440/1920 (desktop), 3440 (ultrawide), expanded
and collapsed navigation, relevant EN/SW text, keyboard access and reduced motion.
Capture meaningful before/after screenshots. A still image does not prove motion:
verify changing positions over time, hover pause/resume, or transition behaviour.
Report observed problems and evidence; do not keep increasing a subjective rating
until it sounds good. See [[WORKFLOW]] for handoffs and release boundaries.
