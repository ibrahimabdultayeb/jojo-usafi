# Admin dashboard states — 1 December 2026

The previous dashboard mixed fixed page loaders, small link badges and differently styled form messages. The fixed loader ignored the sidebar, pending buttons changed width, and some failed reads were represented as empty results. This checkpoint gives the admin one state system and a more readable dark workspace.

## Changes

- Page loading is cardless and centered in the available workspace, accounting for the expanded or collapsed sidebar and mobile navigation. The initial server layout also has a loading fallback. After twelve seconds, a slow-response message offers a deliberate page reload.
- Signed-out routes use the full viewport for their loading fallback, even before the sign-in panel appears; workspace routes retain the sidebar-aware height.
- Link navigation uses one workspace overlay. The old page becomes inert while it is pending. A mobile navigation link remains mounted invisibly after its menu closes, so feedback does not disappear before the destination is ready.
- Button loaders sit exactly in the button center while the original label preserves its width and accessible name. Toggle and save-status slots have stable dimensions. Only the active order operation spins.
- Empty results fill the remaining page and explain how to recover. First-use empty screens, filtered results, unavailable pages, missing pages and access restrictions have distinct messages. Compact overview states fit their own panels.
- Failed saves use persistent inline messages, retain entered values and keep focus inside the modal. Successful order updates use a dismissible notification anchored to the viewport, outside container-query layout boundaries.
- Larger labels, clearer panel borders, softer shadows, consistent spacing and short fades improve hierarchy. Recent customer names wrap in full. Customer rows reflow at narrow widths.
- The sidebar preference is server-readable, preventing an expanded sidebar from flashing before the saved collapsed state is restored.
- Failed activity reads and customer order-total reads now reach the recovery boundary instead of displaying an empty history or zero spend.

## Verification

| Check | Observed result |
| --- | --- |
| Automated suite | 260 tests across 22 files passed, including three new unavailable-data/empty-data tests |
| TypeScript and ESLint | Passed |
| Local production build | Completed all 220 static pages; local catalogue revalidation emitted network-fetch warnings, so the staging deployment remains the clean-host build check |
| Page loading | Loader center matched the content area with both 312px and 88px sidebar widths |
| Pending navigation | One loader, old content inert, sidebar available; mobile menu close preserved the pending state |
| Button loading | Lattice centered inside a 48px button without changing its dimensions |
| Empty orders | Card filled the area below filters with a 32px bottom gutter at the desktop check size |
| Failed dialog save | Entered text survived; focus stayed in the dialog during save and returned to its submit button after failure |
| Successful action | Notification was attached to the document body and stayed 24px above the viewport bottom on a scrolled order page |
| Delivery zones | Exactly one first-use empty state; no duplicate legacy card |
| Catalogue decisions | Selected choice alone showed a centered loader, with zero horizontal or vertical center offset; failed decisions kept both choices available |
| Responsive reflow | Orders and inventory checked down to 340 CSS pixels and orders up to 2726 CSS pixels; no horizontal overflow or clipped order names/actions observed |

Visual checks imported the real source components into an isolated local fixture. Orders, contacts and action responses were synthetic; no real order, payment, staff or stock record was changed. The navigation fixture simulated delayed Next link status. Width checks used ordinary browser zoom, not a physical mobile device or device emulation.

The staging admin session was signed out. Authenticated end-to-end mutations and real Next navigation latency therefore remain unverified. Passing fixture checks does not establish production readiness or justify the earlier whole-site 8/10 rating. The business and launch gates in `LAUNCH_CHECKLIST.md` remain open.

## Visual evidence

These screenshots show the updated source components with test data.

![Full-height empty orders state](qa/dashboard-empty-state-2026-12-01.jpg)

![Centered cardless loading state](qa/dashboard-loading-state-2026-12-01.jpg)

Scope: `release/storefront-staging` only. No production release or database migration.
