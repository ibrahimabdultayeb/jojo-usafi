# Jojo Usafi · Admin theme 3

[Owner Overview, desktop](overview-1440.jpg) · [Mobile](overview-390.jpg) · [Collapsed sidebar](collapsed-1440.jpg)

## Reference comparison

| Super Admin reference | Jojo Usafi implementation |
| --- | --- |
| Ref 05 uses a green glow behind layered dashboard panels. | Blue and teal light sits behind translucent navy cards. Pattern Waves remains visible at 15% opacity. Thin dividers and a top highlight separate panels from the page. |
| Refs 03 and 05 place four metrics across the top. | Four KPI cards use tabular figures, comparison labels and green activity lines. The action row stays above them. Phones use two columns. |
| Ref 05 pairs a large green chart with horizontal bars. | Daily Trend uses green bars for daily totals and a dashed blue previous period. Order Pipeline shows stage names, counts and median times with colour accents. |
| Ref 09 uses small status markers and aligned data. | Best Sellers uses segmented green meters with printed percentages. Delivery rows keep the status words in coloured badges. |
| Ref 03 uses a compact sidebar and top bar. | The branch navigation retains role-specific links. The left-hand toggle stays in place as the sidebar narrows from 284 to 88 CSS pixels. |

## Shared tokens

Existing names remain available in `src/app/(admin)/admin/admin.css`.

| New token | Use |
| --- | --- |
| `--admin-panel` | Translucent card background over the navy page |
| `--admin-depth` | Inset highlight and soft outer shadow |
| `--admin-radius` | 16px panel corners |
| `--admin-control-radius` | 10px control corners |
| `--admin-gap` | 16px grid gutter |
| `--admin-green` | Current series and segmented meters |
| `--admin-purple` | Third data accent alongside the existing blue |

Use the opaque surface token for popovers, the raised token for controls and the hover token for row interaction. Use text or shape alongside status colours.

## Browser and contrast checks

The 44 × 44 CSS pixel sidebar control held its top-left corner at (22, 16) through collapse and expansion. The browser clicked the original centre twice with motion enabled. The title checks covered Catalogue Sync, Activity Log, Delivery Zones, Team & Permissions, Order Issues, Bei Za Kununua and the Kiswahili greeting.

The solid colour regression suite checks 40 foreground/background combinations against 4.5:1. The least contrast for a muted or subtle token on page, panel, raised, hover and selected backgrounds is 5.14:1. White text on the primary action is 6.12:1 and 5.34:1 on hover.

| Page and width | Axe passes | Axe incomplete | Violations | Rendered samples | Minimum sampled |
| --- | ---: | ---: | ---: | ---: | ---: |
| [sign-in-1440](sign-in-1440.jpg) | 3 | 14 | 0 | 24 | 6.03:1 |
| [sign-in-390](sign-in-390.jpg) | 3 | 10 | 0 | 18 | 6.03:1 |
| [overview-1440](overview-1440.jpg) | 43 | 193 | 0 | 468 | 5.86:1 |
| [overview-390](overview-390.jpg) | 35 | 161 | 0 | 324 | 5.86:1 |
| [orders-1440](orders-1440.jpg) | 350 | 1349 | 0 | 155 | 5.86:1 |
| [orders-390](orders-390.jpg) | 350 | 2139 | 0 | 51 | 5.94:1 |
| [products-1440](products-1440.jpg) | 501 | 987 | 0 | 189 | 5.86:1 |
| [products-390](products-390.jpg) | 507 | 962 | 0 | 62 | 5.94:1 |
| [inventory-1440](inventory-1440.jpg) | 2815 | 65 | 0 | 180 | 5.86:1 |
| [inventory-390](inventory-390.jpg) | 2839 | 22 | 0 | 56 | 5.94:1 |

Axe tested the colour-contrast rule in Chromium and reported zero violations, 7,446 passing node checks and 5,902 incomplete checks. The second check sampled 1,527 rendered positions. Its incomplete results include gradients and translucent backgrounds. A second check compared computed foreground colours with sampled background pixels after hiding text and SVGs. It covered the visible viewport and scrolled through Overview. Samples may repeat across scroll positions. This adds evidence for layered surfaces and does not certify every pixel or interaction state.

## Evidence and limits

- Production build on loopback port 3491 with local Docker only. Sign-in was checked signed out. Overview, Orders, Products and Inventory used an authenticated local Owner. The 11 JPEGs include a collapsed view.
- The Overview reflects disposable local QA data including 75 completed orders labelled ADM-THEME-3 LOCAL sample. No live customer traffic or business estimates are represented. Profit reflects only the share with cost data.
- The shared Docker stack restarted during verification. The browser completed all ten contrast scans and the toggle check on the final build. The final Overview also fit 430, 768, 1024, 1920 and 3440 CSS pixels without page overflow. Title checks passed in the initial run at 336485f. A repeat after the extra widths timed out waiting for a heading. Subsequent changes were CSS and contrast tests.
- Checks at `17e5a42` included `npx tsc --noEmit`, `npx eslint src`, `npm test --silent` (910 passed) and `npm run i18n:check` (600 keys). `npm run build` passed on `fdb2c4b`. The only subsequent source addition was the colour test.
