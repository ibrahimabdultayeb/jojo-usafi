# ADMIN-THEME-B · Navy rail applied to the staff admin

20 December 2026. The real admin now uses **theme B · Navy rail** from [themes.md](../../design/admin-mockups/themes.md):
- a light working area: page `#F3F6FA`, white cards with a hairline and a soft shadow, navy text `#0A1B3D` and Jojo blue `#1E5FD0`;
- a frame in the storefront's deep brand navy: the sidebar, the phone top bar, the phone menu and the sign-in brand panel.

The public storefront is unchanged. Nothing was pushed or deployed.

## What changed (10 files, all admin-only)

| File | Change |
|---|---|
| `src/app/(admin)/admin/admin.css` | <ul><li>Every admin colour is now a token on `.admin-root`, with the theme B values, plus `--admin-rail-*` navy tokens and the 12 chart tokens (`--surface` … `--warning`).</li><li>`color-scheme: light`, so form controls and the page scrollbar are light.</li><li>The navy areas re-scope the same token names and keep `color-scheme: dark`, so the rail's own scrollbar stays dark.</li><li>The Tailwind colour remaps follow whichever area they sit in.</li><li>Every hard-coded sidebar colour listed in themes.md is replaced: gradient, headings, icons, counts, rail counts, tooltip and avatar.</li><li>Status colours use the light-background set; shadows, the scrim, the danger button and photo tiles all come from tokens.</li></ul> |
| `src/app/(admin)/admin/auth.css` | Sign-in screens use `color-scheme: light`, the navy brand panel, tokenised shadows, focus colour and button text, and 3:1 field borders. |
| `src/app/(admin)/admin/layout.tsx` | Browser address-bar colour `#0E2A5C`, matching the navy phone header. |
| `src/components/admin/AdminShell.tsx` | Exports `isBareAdminRoute` (the existing sign-in route list) so the background can use it. |
| `src/components/admin/AdminBackground.tsx` | The moving Pattern Waves background now runs on the sign-in, setup and password screens only. The working screens are a flat light page, as in the approved mockups and the React Bits catalogue. |
| `src/components/admin/kit/kit.css` | The switch track, knob, shadows and spinner, the hover glow and the hint shadow all come from tokens. Previously the knob followed the text colour, which would have turned it navy. Kit cards gain the soft card shadow. |
| `src/components/admin/kit/swipe-toast.css` | Toast shadow uses `--admin-shadow-pop`; a page-coloured shadow would vanish on a light page. |
| `src/components/admin/MagicBento.tsx` | Hover glow uses `--admin-glow-tint` instead of white, which is invisible on white cards. |
| `src/components/admin/overview/journey.module.css` | Button text uses `--admin-on-action`. |
| `src/components/admin/theme-contrast.test.ts` | <ul><li>Contrast is now direction-independent, using the real WCAG formula; the old check only worked for light text on dark.</li><li>It guards the Navy rail palette and the light `color-scheme`.</li><li>New checks: 3:1 for borders and focus rings, navy rail text pairs, and that all 12 chart tokens exist.</li></ul> |

No light/dark switch exists in the admin, so none was added. Icons and filter components were not changed.

## Checks

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | Pass: 115 files, 1,100 tests, including the updated contrast test |
| `npm run i18n:check` | Pass: 1,681 keys, EN and SW in sync |
| `npm run lint` | **Fails on 15 errors, all in older QA helper scripts under `docs/qa/`** (`ADM-NAV-SPEED`, `ADM-NAV-STALL`, `AUDIT2-A`, `UI-23`, from commit 184777a3 and earlier). They use `require()`. None is in `src/` or in a file changed here. `npx eslint src` passes with 0 errors. |
| Production build | Pass, against the local Supabase stack only (`127.0.0.1:54321`, the address was checked before building) |

## Screenshots (62, at most 110 KB each)

Production build on port 3017 against local Supabase, signed in as the disposable local Owner, with reduced motion. Each shot is the first screen.

- **Signed-in pages, English (1440 and 390):**
  - Overview [1440](1440-overview.jpg) · [390](390-overview.jpg)
  - Orders [1440](1440-orders.jpg) · [390](390-orders.jpg)
  - Order [1440](1440-order.jpg) · [390](390-order.jpg)
  - Order Issues [1440](1440-order-issues.jpg) · [390](390-order-issues.jpg)
  - Order with an issue [1440](1440-issue.jpg) · [390](390-issue.jpg)
  - Products [1440](1440-products.jpg) · [390](390-products.jpg)
  - Product [1440](1440-product.jpg) · [390](390-product.jpg)
  - Cost Prices [1440](1440-cost-prices.jpg) · [390](390-cost-prices.jpg)
  - Inventory [1440](1440-inventory.jpg) · [390](390-inventory.jpg)
  - Customers [1440](1440-customers.jpg) · [390](390-customers.jpg)
  - Customer [1440](1440-customer.jpg) · [390](390-customer.jpg)
  - More [1440](1440-more.jpg) · [390](390-more.jpg)
  - Activity [1440](1440-activity.jpg) · [390](390-activity.jpg)
  - Reports [1440](1440-analytics.jpg) · [390](390-analytics.jpg)
  - Website Journey [1440](1440-journey.jpg) · [390](390-journey.jpg)
  - Catalogue Sync [1440](1440-sync.jpg) · [390](390-sync.jpg)
  - Delivery Zones [1440](1440-zones.jpg) · [390](390-zones.jpg)
  - Media [1440](1440-media.jpg) · [390](390-media.jpg)
  - Store Settings [1440](1440-settings.jpg) · [390](390-settings.jpg)
  - Team [1440](1440-staff.jpg) · [390](390-staff.jpg)
  - Website [1440](1440-website.jpg) · [390](390-website.jpg)
  - Admin Kit [1440](1440-kit.jpg) · [390](390-kit.jpg) · [switches](1440-kit-switches.jpg)
  - Missing page [1440](1440-missing.jpg) · [390](390-missing.jpg)
- **Sidebar and shell:**
  - [expanded](1440-overview.jpg) · [collapsed rail](1440-rail-overview.jpg) · [rail tooltip](1440-rail-tooltip.jpg) · [profile menu](1440-profile-menu.jpg)
  - [phone navy header](390-overview.jpg) · [phone menu sheet](390-menu-sheet.jpg)
  - dialog [1440](1440-dialog.jpg) · [phone sheet](390-dialog.jpg). These were opened and closed; nothing was submitted.
- **Kiswahili sample:** [Orders, 1440](1440-sw-orders.jpg)
- **Sign-in screens (signed out):**
  - Sign in [1440](1440-sign-in.jpg) · [390](390-sign-in.jpg)
  - Forgot password [1440](1440-forgot.jpg) · [390](390-forgot.jpg)
  - Set password [1440](1440-set-password.jpg) · [390](390-set-password.jpg)
  - Setup [1440](1440-setup.jpg) · [390](390-setup.jpg)

## Contrast spot-checks, measured in the live admin

The text colour and the background actually behind it were read from the running pages. AA needs 4.5:1 for text and 3:1 for focus rings. **All passed.**

| What | Colours | Ratio |
|---|---|---|
| Muted text: order time, phone and zone, waiting time | `#55688A` on `#FFFFFF` | 5.62:1 |
| Order status chips: Preparing / Confirmed | `#1E5FD0` on `#E5EDFB` | 4.95:1 |
| Order status chip: New order | `#8A5000` on `#FFF2D9` | 5.87:1 |
| Delivery failed chip, down badge | `#BE2334` on `#FDE8EA` | 5.15:1 |
| Completed chip, "In stock" badge, up badge | `#137A3A` on `#E2F4E8` | 4.74:1 |
| Neutral chip | `#33476A` on `#EEF2F8` | 8.31:1 |
| Sidebar links on the navy rail | `#D6E3F5` on `#12336B` | 9.44:1 |
| Sidebar section headings | `#A9C1E4` on `#12336B` | 6.68:1 |
| Sidebar current page | `#FFFFFF` on `#2559B5` | 6.61:1 |
| Focus ring in the navy rail (keyboard Tab) | `#FFFFFF` on `#12336B` | 12.27:1 |
| Focus ring on an order link (keyboard Tab) | `#1E5FD0` on `#FFFFFF` | 5.83:1 |
| Focus ring on the "View store" header link (keyboard Tab) | `#55688A` on `#F3F6FA` | 5.19:1 |

The token-level checks in `theme-contrast.test.ts` also pass: every text token on every surface, the status pairs, the buttons, the 3:1 borders and focus, and the navy rail pairs.

## Left for other branches (not edited, as agreed)

- `src/components/admin/products/productEditor.module.css`:
  - line 47: `.photoFrame { background:#fff }`, which should become `var(--admin-photo)`;
  - line 82: `.switchThumb { background:#fff }`, which should become `var(--admin-thumb)`.
  Both already look right in the light theme.
- `src/components/admin/settings/settings-motion.css`: lines 24, 28 and 39 hold fallback colours inside `var()`: `rgb(255 255 255 / .12)`, `#3b82f6` and `rgb(59 130 246 / .18)`. They are used only if a token is missing, and the tokens exist. Drop the fallbacks when rebuilding.
- Tailwind colour classes in `ProductsBrowser.tsx`, `ShopSettingsEditor.tsx` and `LogoUploader.tsx` are not hard-coded colours: the admin re-points them at tokens, and they render correctly in the screenshots.

## Notes

- `src/app/global-error.tsx` (the whole-app crash screen) still sets `#0c1727` for its admin branch. It renders outside the admin stylesheet, so it can't read tokens. Brand navy already suits Navy rail.
- The browser address-bar colour in `layout.tsx` is page metadata and can't read CSS, so it is written as `#0E2A5C` with a comment pointing at `--admin-rail-solid`.
- The only `#000` left in `admin.css` is the alpha mask that fades the sidebar's scroll edges, not a visible colour.
