# Staff admin icons

[Compare the original 66 admin icons offline](../../design/admin-mockups/icons.html). Search for “settings” and select **Show originals from the More menu** to see the old wallet. Store Settings now uses a gear. Catalogue Sync uses curved arrows.

The sidebar, rail and phone menu share 14 distinct icons. Staff pages, sign-in and notices use the same set. The shop icons, WhatsApp logo and animated status marks stay unchanged.

Icons inherit their colour. The 1.8 stroke keeps small lines visible and leaves room inside the gear. Controls use 16 px, navigation 20 px and prominent marks 24 px. Screen readers skip decorative icons and read labelled standalone ones.

## Screenshots

The screenshots show the current theme with names and phone numbers masked. The comparison sheet shows navy and white.

| View | Desktop · 1440 × 980 | Phone · 390 × 844 |
| --- | --- | --- |
| Overview | [Expanded sidebar](1440-overview.jpg) | [Overview](390-overview.jpg) |
| Orders | [Orders list](1440-orders.jpg) | [Orders list](390-orders.jpg) |
| Navigation | [Collapsed rail](1440-rail.jpg) · [Settings tooltip](1440-tooltip.jpg) · [Account menu](1440-account.jpg) | [Menu](390-sheet.jpg) · [Lower menu](390-sheet-more.jpg) |

## Checks and download sizes

Both builds used local Supabase only. The final build took 34 seconds. Next.js reported these first-load JavaScript sizes.

| Screen | Before | After | Change |
| --- | ---: | ---: | ---: |
| Overview | 228 kB | 244 kB | +16 kB |
| Orders | 256 kB | 272 kB | +16 kB |
| More | 232 kB | 247 kB | +15 kB |
| Kit | 253 kB | 267 kB | +14 kB |

- Typecheck, lint, tests, translation checks and production build passed. All 1,100 tests passed and 1,681 translation keys matched.
- Lint initially flagged 41 imports. A separate configuration change excludes local `tmp/` files and permits CommonJS imports in `docs/qa/**/*.cjs`. Application rules are unchanged. Twelve existing warnings remain.
- Playwright verified sign-in, navigation, the settings tooltip and phone access to Orders on port 3014. No page errors or horizontal overflow. The offline sheet passed at seven widths with zero network requests.
- Exact versions and MIT notices are recorded in `THIRD_PARTY_NOTICES.md`. The shop error screen no longer imports staff controls. No staff gear drawing appeared in non-admin bundles.

## Before the parallel rebuilds

This list records what remained at the first handoff. The Products and Store Settings update follows below.

| Area | Remaining original names or uses |
| --- | --- |
| `src/components/admin/products/` | ProductEditor uses `arrowUpRight`, `check`, `chevronDown`, `plus` and `package`. ProductPhoto uses `package`, `plus` and `trash`. ProductsBrowser uses `search` and `package`. |
| `src/components/admin/settings/` | ShopSettingsEditor uses `clock` for a waiting note. Use `pending`. |
| `src/app/(admin)/admin/products/` and `src/app/(admin)/admin/more/settings/` | No direct icon calls or inline icon drawings. |
| Filters | AdminToolbar uses `search`, `close` and `settings`. Use `filter` for the funnel. RangePicker uses `chevronDown`. The shared GlideSelect still draws `chevronDown` and `check`. Keep its shop version intact. |

Compared setup `5041250b` with `bbfc3162`. The kit, shell and page commits are `f947bd2d`, `a1171d8f` and `2917cdd4`.

## Products and Store Settings follow-up

| Light theme | 1440 × 980 | 390 × 844 |
| --- | --- | --- |
| Products | [Product list](1440-products.jpg) | [Product list](390-products.jpg) · [Filters](390-products-filters.jpg) · [Archive](390-archive.jpg) |
| Store Settings | [Settings](1440-settings.jpg) | [Settings](390-settings.jpg) · [Order Holding](390-settings-holding.jpg) |

Commit `97f64431` replaced all 21 uses of the old icon component. The four folders contain no hand-drawn SVG icons. Archive and Unarchive now have distinct arrows. The WhatsApp logo and animated status marks are unchanged.

Signed-in Chromium checks used local Supabase. At both screenshot sizes, the rendered icons matched the Hugeicons drawings, inherited their colour and stayed out of the keyboard tab order. Both pages passed layout checks in English and Kiswahili at seven widths from 390 to 3440 pixels. No product or settings changes were saved.

`npm run typecheck`, `npx eslint src` (three existing warnings), `npm test` (1,132 passed), `npm run i18n:check` (1,736 keys) and `npm run build` passed.
