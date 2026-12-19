# Admin design restore

Local Owner review · 19 December 2026 · No push, deployment or publication

## Before and after

The left column shows committed [ADM-12 fixtures](../ADM-12/) from 18 December, commit `e8e9b9a`. The right column shows new Chromium captures from the local build. The old data and the newer controls differ. The design reference for the code was `e9c7033`.

| Previous charcoal fixture | Restored local build |
| --- | --- |
| ![Previous overview-1440](../ADM-12/fixture-overview-1440.jpg) | ![Restored overview-1440](owner-overview-1440.jpg) |
| ![Previous products-1440](../ADM-12/fixture-products-1440.jpg) | ![Restored products-1440](owner-products-1440.jpg) |
| ![Previous overview-390](../ADM-12/fixture-overview-390.jpg) | ![Restored overview-390](owner-overview-390.jpg) |
| ![Previous sign-in-1440](../ADM-12/fixture-sign-in-1440.jpg) | ![Restored sign-in-1440](guest-sign-in-1440.jpg) |

## Restoration and retained features

- Restored flat charcoal across the workspace, dialogs, sign-in, password recovery and setup. The page and header use `#0b0c0e`. Surfaces use `#121417`, `#181b1f` and `#202327`. The waves are at 32% opacity. The scrollbar uses `#3b4048` over `#0b0c0e`, including nested scrolling areas.
- Restored the 312 px sidebar, 88 px rail, desktop padding of `32px clamp(20px,2.5vw,44px)`, original borders, 12 px panels and roomier Overview. The toggle remains first in the row so its position stays fixed.
- Restored the old blue and neutral chart series, muted comparisons, meter and sparkline shading. Journey uses solid bars and the blue action colour. Coverage hatching remains to distinguish gaps.
- Kept list search and filters, simplified product editing, activity details, staff last-seen, per-column sync, website drafts, preview, publication controls and logo upload. They inherit the shared tokens. No publish or save action was exercised.
- Kept sessions, conversion, tracking dates, coverage, Journey and Definitions. Mobile KPI descriptions stay visible. English and Kiswahili Title Case, date formatting, customer rows without spend and the F01–F06 fixes remain. No storefront, permissions, schema or business logic changes.

## Contrast

The old subtle label `#9098a3` on selected blue `#203958` measured 4.03:1. Darkening the background by eight RGB steps to `#183150` gives 4.52:1. Seven steps gave 4.46:1. This was the only adjustment to a legacy palette token. Setup and Journey use white action text. The contrast guard still checks all 40 label, series, status and action combinations, plus the charcoal base and primary action against the panel.

## Verification

Merged the local setup branch through `9b01608`, the planning commit after `8c33d2a`. Committed the first successful build as `0afe4d8` before captures. The final pass also restored the original sparkline fill and applied the requested scrollbar colours to nested areas.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | Passed |
| `npm test --silent` | 1,015 passed in 99 files |
| `npm run build` | Passed with local Docker configuration |
| Chromium and axe | 87 scans across 29 page and role combinations at 390, 768 and 1440 px. Zero reported colour-contrast violations and zero horizontal page overflows. |
| Extra widths | Overview, Products with `lang=sw` and Journey passed overflow checks at 430, 1024, 1920 and 3440 px. |
| Keyboard and motion | Both roles collapsed and expanded the sidebar with Enter. The toggle stayed at x 20, y 24 over 22 animation frames per transition. Captures used reduced motion. |
| Gallery | 58 viewport JPEGs, largest 147,164 bytes. All links checked. |

### Contrast evidence and limits

| Session | Scans | axe passing nodes | axe incomplete nodes | Computed text pairs checked |
| --- | ---: | ---: | ---: | ---: |
| Signed out | 9 | 58 | 36 | 57 |
| Owner | 39 | 5,683 | 608 | 526 |
| Order staff | 39 | 3,251 | 327 | 402 |

Counts include repeats across widths. A separate Chromium check compared visible RGB text with composited ancestor background colours, using 4.5:1 for normal text and 3:1 for large text. It found no failures. This check does not resolve every axe uncertainty, such as text over imagery, canvas or gradients. The results cover the captured states and do not certify every interaction.

Used existing confirmed local test accounts via local Supabase authentication. Browser traffic was limited to loopback. No hosted access, SQL, migration, seed, reset or business-data edits. Setup shows an existing Owner. Sync shows the local disconnected state. The gallery does not exercise a live import, logo upload, first-Owner claim or publication. The local server was stopped.

**Next step** — Owner review of the four comparisons and role views before integration.

## Gallery

Open a width to inspect the JPEG. Order staff see the access state or limited controls that the app permits. The Edit Product URL came from the Owner list because the staff list provided no edit link.

| Page | Owner | Order staff |
| --- | --- | --- |
| Overview | [390](owner-overview-390.jpg) · [1440](owner-overview-1440.jpg) | [390](order_staff-overview-390.jpg) · [1440](order_staff-overview-1440.jpg) |
| Orders | [390](owner-orders-390.jpg) · [1440](owner-orders-1440.jpg) | [390](order_staff-orders-390.jpg) · [1440](order_staff-orders-1440.jpg) |
| Order detail | [390](owner-detail-390.jpg) · [1440](owner-detail-1440.jpg) | [390](order_staff-detail-390.jpg) · [1440](order_staff-detail-1440.jpg) |
| Products | [390](owner-products-390.jpg) · [1440](owner-products-1440.jpg) | [390](order_staff-products-390.jpg) · [1440](order_staff-products-1440.jpg) |
| Edit Product | [390](owner-edit-390.jpg) · [1440](owner-edit-1440.jpg) | [390](order_staff-edit-390.jpg) · [1440](order_staff-edit-1440.jpg) |
| Inventory | [390](owner-inventory-390.jpg) · [1440](owner-inventory-1440.jpg) | [390](order_staff-inventory-390.jpg) · [1440](order_staff-inventory-1440.jpg) |
| Customers | [390](owner-customers-390.jpg) · [1440](owner-customers-1440.jpg) | [390](order_staff-customers-390.jpg) · [1440](order_staff-customers-1440.jpg) |
| Reports | [390](owner-reports-390.jpg) · [1440](owner-reports-1440.jpg) | [390](order_staff-reports-390.jpg) · [1440](order_staff-reports-1440.jpg) |
| Website Journey | [390](owner-journey-390.jpg) · [1440](owner-journey-1440.jpg) | [390](order_staff-journey-390.jpg) · [1440](order_staff-journey-1440.jpg) |
| Activity Log | [390](owner-activity-390.jpg) · [1440](owner-activity-1440.jpg) | [390](order_staff-activity-390.jpg) · [1440](order_staff-activity-1440.jpg) |
| Website settings | [390](owner-website-390.jpg) · [1440](owner-website-1440.jpg) | [390](order_staff-website-390.jpg) · [1440](order_staff-website-1440.jpg) |
| Delivery Zones | [390](owner-zones-390.jpg) · [1440](owner-zones-1440.jpg) | [390](order_staff-zones-390.jpg) · [1440](order_staff-zones-1440.jpg) |
| Catalogue Sync | [390](owner-sync-390.jpg) · [1440](owner-sync-1440.jpg) | [390](order_staff-sync-390.jpg) · [1440](order_staff-sync-1440.jpg) |

| Signed out | Screenshots |
| --- | --- |
| Sign In | [390](guest-sign-in-390.jpg) · [1440](guest-sign-in-1440.jpg) |
| Setup, already configured | [390](guest-setup-390.jpg) · [1440](guest-setup-1440.jpg) |
| Forgot Password | [390](guest-forgot-390.jpg) · [1440](guest-forgot-1440.jpg) |
