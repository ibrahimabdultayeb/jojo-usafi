# Admin shell and navigation motion

## Scope and handoff

Started at `8c4e1277` and checkpointed the sidebar and navigation in `722db3b6`. No push, deployment, schema change or reset.

- AdminShell leaves the current page interactive while a link is pending. Dimming starts after the quick token and targets half opacity. At the route swap an inert, pointer-transparent copy covers the transition into the destination. The page uses Appear with the base duration and the shared rise distance. Normal navigation focuses the heading without scrolling.
- AdminState delays the lattice until roughly 800 ms and retains the slow-request recovery control. The dashboard keeps its existing skeleton. Twenty loading files including the dashboard cover list, order, detail, editor, card and report layouts. Login, account setup and password forms stay outside the workspace.
- Browser traversal restores the previous scroll offset, skips the entrance and finishes initial row animations. The browser Navigation API signals traversal before a cached route can paint. A popstate listener handles older browsers.
- The sidebar changes layout once per toggle. Labels fade before collapse and after expansion. BranchedMenu uses Collapse and offsets its marker with a transform. The rail and bottom navigation reuse GlideIndicator. The navigation portal slides from the left through scoped CSS. Reduced motion keeps the active treatment, focus cues and immediate or short fades.
- Error and missing-page boundaries use AdminRecovery with Appear. Permission states inside AdminPage inherit the same entrance. No access checks were changed. Unowned forms, lists, toolbar, storefront and the provider wrapper are untouched. The existing pending signal was sufficient, so NavigationFeedback needed no shared changes.
- No change to `ui.tsx` is required for the left slide. The existing Sheet keeps its own 180 ms presence timer. A future shared improvement would be to let the exit animation signal completion, especially when testing in slow motion.

## R0 scores

Reviewer estimates using the R0 criteria in order. A dash excludes a criterion from the mean.

| Area | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 | C10 | R0 | B |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Desktop shell | 9 | 9 | – | – | 9 | 10 | 9 | 8 | 9 | 9 | 5.3 | 9.0 |
| Phone and tablet | 9 | 9 | – | – | 9 | 10 | 9 | 9 | 9 | 9 | 4.9 | 9.1 |
| Loading, error and 404 | 9 | – | 9 | – | – | 9 | 9 | 9 | 9 | 9 | 5.1 | 9.0 |

C1 continuity, C2 feedback, C3 loading, C4 lists, C5 overlays, C6 navigation, C7 timing, C8 layout stability, C9 accessibility and reduced motion, C10 polish. The desktop score reflects one visible layout change at the width switch. The skeleton shapes anticipate each family of screens without reproducing every field.

## Browser evidence

Authenticated Chromium against the local Supabase at 127.0.0.1:54321. The supplied local seed script found both disposable accounts. Each build used Next on port 3004 with its own loopback address. The error server simulated an unsuccessful local Orders read without changing the database.

The strips use the R0 helper. Frames sample the animation clock at 0, 60, 120, 200 and 400 ms plus settled. CSS and browser animations ran at quarter speed, Back at half speed. Network, timers and JavaScript stayed at real speed. The labels include actual elapsed times. A timer-driven sheet unmount can therefore finish before the slowed visual exit. Each responsive control is shown at the width where it exists.

| Interaction | 1440 × 900 | Reduced | 390 × 844 | Reduced |
|---|---|---|---|---|
| Orders → Products | [Strip](orders-products-1440-full.jpg) | [Strip](orders-products-1440-reduced.jpg) | [Strip](orders-products-390-full.jpg) | [Strip](orders-products-390-reduced.jpg) |
| Overview → order detail | [Strip](overview-detail-1440-full.jpg) | [Strip](overview-detail-1440-reduced.jpg) | [Strip](overview-detail-390-full.jpg) | [Strip](overview-detail-390-reduced.jpg) |
| Back | [Strip](back-1440-full.jpg) | [Strip](back-1440-reduced.jpg) | [Strip](back-390-full.jpg) | [Strip](back-390-reduced.jpg) |
| 404 | [Strip](404-1440-full.jpg) | [Strip](404-1440-reduced.jpg) | [Strip](404-390-full.jpg) | [Strip](404-390-reduced.jpg) |
| Error fixture | [Strip](error-1440-full.jpg) | [Strip](error-1440-reduced.jpg) | [Strip](error-390-full.jpg) | [Strip](error-390-reduced.jpg) |
| Collapse | [Strip](collapse-1440-full.jpg) | [Strip](collapse-1440-reduced.jpg) | – | – |
| Expand | [Strip](expand-1440-full.jpg) | [Strip](expand-1440-reduced.jpg) | – | – |
| Rail switch | [Strip](rail-1440-full.jpg) | [Strip](rail-1440-reduced.jpg) | – | – |
| Bottom switch | – | – | [Strip](bottom-390-full.jpg) | [Strip](bottom-390-reduced.jpg) |
| Menu open | – | – | [Strip](menu-open-390-full.jpg) | [Strip](menu-open-390-reduced.jpg) |
| Menu close | – | – | [Strip](menu-close-390-full.jpg) | [Strip](menu-close-390-reduced.jpg) |

The 32 JPEGs are at most 81,660 bytes each. Additional real-time Chromium checks found the following.

- On a delayed Products response the outgoing page was fully visible at 95 ms, at opacity 0.61 at 162 ms and 0.50 at 280 ms. The lattice first appeared at 828 ms. No sampled frame lacked both the page and its replacement. The pending overlay and streamed loader have separate timers, so the lattice can recede when the skeleton takes over.
- Returning to Orders at 310 px and going forward to Products at 450 px restored each offset. The page and sampled visible row were fully opaque from the first restored frame. Normal navigation and the tablet menu link focused H1. Escape returned focus to the menu trigger. Error and 404 headings received focus and the recovery controls accepted keyboard focus.
- Reversal during sidebar collapse passed. At normal speed collapse and expand each produced one input-associated layout shift (0.145 and 0.148). This is still a visible layout change, although it avoids frame-by-frame width reflow. The slowed strip can carry it outside the normal input window.
- No horizontal page overflow on Orders at 390, 430, 768, 1024, 1440, 1920 or 3440 CSS pixels. The branch toggle on the Swahili URL collapsed to zero height and became inert, then reopened via Enter.

## Settled pixel comparisons

Each count is the number of unequal RGB pixels at 1440 × 900 or 390 × 844, device scale 1, with no masks or tolerance. The starting build and candidate ran together, using the same local order. The existing saved preference held the decorative background still. Fonts loaded and finite animations finished before capture.

| View | Start desktop | Start phone | Main desktop | Main phone |
|---|---:|---:|---:|---:|
| Overview | 0 | 0 | HTTP 500 | HTTP 500 |
| Orders | 0 | 0 | HTTP 500 | HTTP 500 |
| Order detail | 0 | 0 | HTTP 500 | HTTP 500 |
| Products | 0 | 0 | 1,291,801 | 327,627 |
| Settings | 0 | 0 | 1,295,944 | 329,160 |
| 404 screen | 0 | 0 | 1,295,900 | 329,116 |

The start is the merged local setup branch at `8c4e1277`. Desktop Settings showed 18 different edge pixels around the sidebar toggle on one capture at 1.5 seconds after network idle. Three repeat comparisons at 2.8 seconds all returned zero. The unknown path displayed the missing-page UI with streamed HTTP 200 on both the start and candidate.

Main parity is unmet. The available main reference was `origin/main` at `e575e1c9`. Its older Orders query requests the missing column `orders.staff_note`. Three views failed at both widths, so their error documents were excluded from pixel counts. The other views use the older admin design. Neither the database nor the approved look was changed to match that reference.

## Checks and limits

All five commands passed. The build retained unrelated warnings.

- `npx tsc --noEmit`
- `npx eslint src --quiet`
- `npm run i18n:check` with 899 matching keys
- `npm test --silent` with 1,037 passing tests
- `npm run build`

The scores are a self-assessment. The browser evidence covers Chromium. Other engines, physical phones, live screen-reader announcements and a separate restricted-role session were not verified. Keep the current branch as the visual reference when integrating the next area.

## Reconcile

Merge `60499d49` on B incorporates local setup `5910f3cdc0dc2376acb6dcd727ad50ff50cde50c`. The only conflict was AdminShell. A2’s localized AdminToastProvider now surrounds the entire B workspace, including the navigation sheet. Both production builds used local Supabase at 127.0.0.1:54321.

- Authenticated Chromium at 1440×900 and 390×844. With a deliberate three-second Orders delay, Products remained visible for 105/106 sampled frames before the outgoing layer faded over Orders for 11 frames each. Focus reached H1. Sidebar labels faded before 312→88 px collapse and after expansion. The phone indicator travelled from x=156 to 78. Both 30-day range changes updated the Journey link.
- Unchanged Store Settings social links saved at both sizes. Settings Saved ended at y=764 above phone navigation at 775. Opening the navigation sheet placed the dialog over the still-mounted toast.
- **Intermittent stall observed.** Local demo JU-900257 confirmation returned HTTP 200 but phone UI stayed New without a toast for 18 seconds. Desktop replay showed Confirmed and the toast. Advancing to Preparing on desktop showed the real success toast, and replay on phone showed it above navigation. Replays used the same server response without another write. Earlier JU-900254 confirmation timed out waiting for a toast and a subsequent response capture failed. Both demo orders verified Preparing. No stall fix attempted.
- Settled comparison against local setup only, DPR 1, saved background motion preference, no masks. Orders, JU-900252 detail, Products, Store Settings and admin 404 each had zero differing pixels at both sizes including repeats. Overview initially differed by 29/57 pixels at Journey tile edges. Same-page repeats were stable, but independent reloads varied within each build by up to 158/113 pixels. Exact cross-build matches obtained at both sizes. No persistent build-specific difference isolated.
- Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (906 keys), `npm test --silent` (1,043 tests) and `npm run build` (existing warnings). Follow up on the phone refresh stall with Backend.
