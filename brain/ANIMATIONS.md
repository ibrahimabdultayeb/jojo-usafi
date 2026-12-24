# Approved animations

The owner's chosen animations. See [[DESIGN]] for the wider visual rules.

**Read this before building or mocking up anything that opens, changes, loads, counts, slides or
responds to a tap. If the situation is listed, use that animation. Never use a plain browser
control, a new effect or a lookalike in its place.** This covers the shop, the admin and every
mockup, on phones, tablets and PCs. When the owner approves or rejects an animation, update this
note in the same piece of work.

## Chosen by the owner

| When | Use | Where it lives | Key details |
|---|---|---|---|
| Any dropdown | React Bits [Glide Select](https://reactbits.dev/micro/glide-select) | `src/components/ui/GlideSelect.tsx` | Opens from its corner in 180ms, closes in 120ms; the highlight glides between rows in 220ms; tick on the chosen row. No plain `<select>` on screen, ever. |
| Add to cart on a product card | Full-width blue bar below the price | `CardStepper` in `src/components/product/AddToCartControl.tsx` and `CardStepper.module.css` | Keep one mounted bar, 34px painted inside a 44px target. The plus glides from centre to right in 300ms with `cubic-bezier(0.34,1.45,0.64,1)` as blue eases to the light tint. After 100ms the bin and count enter from the left over 200ms. Show minus above one. At zero the contents fade in 100ms and slide back in 160ms while the plus returns and the blue fills in 300ms. Keep the centre tappable for repeated adds. Skip transitions for reduced motion and saved quantities. |
| Add to cart on the product page | The quantity and button gliding widths together | `AddToCartButton`, same file | 380ms `cubic-bezier(0.32,0.72,0,1)`; nothing below moves. |
| Changing size on the product page | Smooth photo cross-fade and gentle scroll | `src/components/product/variant-switch.ts` | Loader in the centre while a photo loads; never snaps to the top. |
| Product photos on phones and tablets | Swipe between sizes; the photo follows the finger and settles | `src/components/product/`, see `docs/qa/REDESIGN-PRODUCT/REPORT.md` | From the approved mockup. One size per swipe; dots follow. |
| Add bar on the product page | Slides up once Add To Cart has scrolled away | `src/components/product/PdpAddBar.tsx` | 240ms, from the approved mockup. Only one bottom bar at a time. |
| Menu and cart opening | The layered side drawer from the right | `src/components/ui/SlideOver.tsx`, `src/components/layout/StaggeredMenu.tsx` | Blue and green layers, then the panel, then items one after another. Same on phones, tablets and PC. |
| Arrows on links | Arrow swap | `src/components/ui/ArrowSwap.tsx` | One forward pass, 620ms, small hover area, never replays on leaving. Once on tap on phones. |
| Category tiles | The same arrow swap, started from anywhere on the card (owner, 24 Dec) | `src/components/ui/CategoryTile.tsx`, `ArrowSwap.tsx` | Only one tile may animate at a time. Moving to another tile stops the last one at once, and a fast sweep across tiles must not leave a trail. Never replays on leaving. |
| Shop By Need on PC | The scroll-driven slides with drawn backgrounds | `src/components/home/NeedCarousel.tsx`, `NeedMotif.tsx` | "I love the animation." Do not change on PC. On phones and tablets: a swipe row that never holds the scroll. |
| Brand logos | React Bits [Logo Loop](https://reactbits.dev/animations/logo-loop) | `src/components/ui/LogoLoop.tsx` | One continuous track, pauses on hover, no playback button. |
| Hero bottles on PC | The round button that grows into "View Product" | `src/components/home/Showroom.tsx` | PC only. Opens towards the left only; the arrow stays exactly where it was (owner, 24 Dec). No arrow circles on phones or tablets. |
| Shop paging | Rolling numbers, sliding pages, gliding page and column pills, moving cards. Products per page always uses Glide Select. | `src/components/shop/paging/` — `ShopPaging.tsx`, `Controls.tsx`, `ResultsTransition.tsx`, `motion.ts`, `paging.module.css`, `viewport.ts`. Shared `src/components/ui/` — `GlideSelect.tsx`, `GlideSelect.css`, `AnimatedList.tsx`, `Loader.tsx`, `LatticeLoader.tsx`. | Numbers roll for 460ms and pills glide for 380ms. Pages exit in 300ms. Cards enter in 520ms after 60ms plus 30ms per card, capped at 300ms delay. Grid moves take 480ms. New cards and filtered results fade for 160ms. Glide Select has a 44px trigger and rows, 180ms corner opening, 120ms close, 220ms highlight, tick, 200ms chevron, 160ms label change and 380ms row entrances staggered by 22ms. No visible native select. Keep clear of sticky bars and the dock. Centre the 864ms Lattice Loader loop. Reduced motion uses instant changes or a 160ms fade. |
| Filters and either/or choices | React Bits [Rubber Segment](https://reactbits.dev/micro/rubber-segment) | `src/components/ui/RubberSegment.tsx`; admin `kit/Segment.tsx` | The admin must use it. Dropdowns stay dropdowns. |
| Lists in the admin | React Bits [Animated List](https://reactbits.dev/components/animated-list) | `src/components/ui/AnimatedList.tsx` | Scale and fade in on scroll, gradient edges, arrow keys. |
| Admin date range | React Bits [Trim Range](https://reactbits.dev/micro/trim-range) | `src/components/admin/charts/TrimRange.tsx` | Always visible, dates written out. |
| Admin charts | Everything animates when any filter changes | `src/components/admin/charts/` | Bars morph, axes glide, numbers roll, rows slide. Nothing pops in. |
| Page and button loading | React Bits [Lattice Loader](https://reactbits.dev/micro/lattice-loader) | `src/components/ui/LatticeLoader.tsx`, `Loader.tsx` | Centred; the button never changes size. |
| Admin sidebar menu | React Bits [Branched Menu](https://reactbits.dev/micro/branched-menu) | Admin sidebar | Opening and closing moves things sideways only. |

## Already in use, follow for consistency

- Language pop-up: 200ms fade with a slight scale, always centred (`LanguageGate.tsx`).
- Filter & Sort on phones: `src/components/ui/BottomSheet.tsx`.
- Admin controls in `src/components/admin/kit/`: Hold Button, Fuse Button, Swipe Toast, Squish
  Switch, Jelly Radio, Spring Check, Scrub Field, Status Mark and Counter, all from React Bits.

## Rejected, never use

- **Star Border**, or any light, glow or star travelling around a button.
- Large white arrow circles over the bottles on phones and tablets.
- Animations that replay when the pointer leaves, or trigger from a large hover area
  (category tiles are the exception, see above).
- Several cards animating at once as the pointer passes over them.
- Bottom sheets for the menu or cart.
- Sections that hold the scroll on phones and tablets.
- A separate playback control for the logo loop.
- Anything that pops in from nowhere, or makes unrelated content jump.

## Always

- Smooth and unhurried; animate position and opacity, not layout, wherever possible.
- The page behind an open pop-up never scrolls.
- People who turn off motion get an instant change or a short fade.
- Check the movement frame by frame, not only the start and end pictures.
- React Bits parts are adapted copies: credit them in `THIRD_PARTY_NOTICES.md`.
