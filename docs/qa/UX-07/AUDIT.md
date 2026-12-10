# UX-07: Round 3 (Product, Checkout, Track order, motion)

Jojo, Design Critic · 2026-12-10 · main `ff88a3d` + fixes (`dea93d0`, `41dde11`, `4c88d23`, `e07d4a1`, `72c2cb0`). Production build.
Data: `ratings.json`, `motion.json`, `nav-motion.json`. State screenshots: `states.mjs` (never clicks "place order").

## Gates
`npm run lint` 0 errors · `npx tsc --noEmit -p .` exit 0 · `npx vitest run` 646/646 · `npm run i18n:check` 380 keys · `npm run build` OK · `git diff --check` clean.

## Ratings (Overall, round 2 → round 3)
| Page | R2 | R3 | | Page | R2 | R3 |
|---|---|---|---|---|---|---|
| Home | 9 | 9 | | Contact/footer | 7 | 7 |
| Shop | 9 | 9 | | Language gate | 9 | 9 |
| **Product** | 8 | **9** | | 404 | 8 | 8 |
| Cart | 9 | 9 | | Admin sign-in | 9 | 9 |
| **Checkout** | 8 | **9** | | **Motion** | n/a | **8** |
| **Track order** | 8 | **9** | | **Site** | 8.5 | **9** |
The Checkout and Track-order lifts are modest, from consistency and form clarity. Native browser validation bubbles can't be captured, so those are not rated.

## What kept them at 8, and the fix
- **Product:** the section heading "GOES WELL WITH" shouted in capitals unlike every other heading, and the details (item code, pack size, category) left "Category" orphaned on a second row. Fixed in `SectionHeading.tsx` (sentence case) and `ProductView.tsx` (three columns from `sm`). `img/before-` / `img/after-product-en-1440.jpg`.
- **Checkout:** fields were slate-50 with slate-200 borders (about 1.2:1 edge), had no invalid style, and relied on a border-colour change alone for focus. Fixed in `CheckoutView.tsx`: slate-300 border, a 4 px focus ring, and a red `user-invalid` state. `img/before-` / `img/after-checkout-en-390.jpg`.
- **Track order:** the same field fix, plus errors were amber while checkout errors are red (now red in `TrackOrderView.tsx`), and the stage numbers were slate-300, almost invisible (now slate-500). `img/before-` / `img/after-track-order-en-390.jpg`.
- Not changed: the disabled "Place order" button and the "Total —" in the checkout summary are honest states, but nothing says why they're disabled. That needs a new string, so it's a Content/Frontend decision.

## Motion review (390 and 1440, normal and reduced motion; `motion.mjs`, `nav-motion.mjs`)
- **Cart drawer: fixed.** It opened in 426 ms and closed in 384 ms. Now 326 ms (240 ms animation plus click and frame latency) and 215 ms. This is a CSS change in `globals.css` (`.slide-over-*`); the enter curve decelerates and the exit accelerates. Reduced motion: 143 ms open, 33 ms close. Monotonic, no jank in 56 sampled frames.
- **Filter change:** the URL changes at about 90 ms, the cards switch 95 → 18 with no empty frame, and layout shift is 0.
- **Add to cart from a card:** the cart badge updates in about 55 ms. That is instant, but it is the only feedback (see handoff 1).
- **Language switch (1440):** the path changes at 94-131 ms with no empty heading frame.
- **Page navigation:** shop → product is instant (about 65 ms, no empty frames). Home → shop shows the unified loader for about 270 ms with empty main content (10-11 polled samples of 25 ms), at both motion settings. That is a brief, intentional loader, and there was no white flash (background constant). → UI-15.
- **Home hero:** the copy is fully visible at the first frame, so there is no entrance animation to judge. Cumulative layout shift is 0 across home, shop, filter and drawer.
- Not measured: the logo loop, hover transitions, and a real slow network (all measurements are on localhost).

## Regression capture
270 cases (EN/SW, 360 to 1920 px): 0 overflow, 0 clipped, 0 distortion, 0 errors, 0 missing focus rings, 0 new layout flags versus round 2 (`diff.mjs`).

## Handoffs to Frontend
1. **`AddToCartControl.tsx`:** add a brief confirmed state (for example a 600 ms check-mark and "Added" on the button) so the 55 ms badge change isn't the only feedback. Respect reduced motion.
2. **Checkout:** a one-line reason under the disabled "Place order" button (for example "Choose your area to continue"). Needs EN and SW strings.
3. Still open from round 2: F10 drawer 15 px gap, F4 contact placeholder.

Rules kept: only the allowed files were edited, no orders were submitted, nothing was written to the database, and the server was stopped (port 3017 free).
