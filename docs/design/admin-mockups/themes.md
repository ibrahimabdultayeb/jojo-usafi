# Lighter admin themes: three options for the Overview

**Chosen: B · Navy rail (20 Dec 2026).** Applied to the real staff admin in ADMIN-THEME-B; see [docs/qa/ADMIN-THEME-B/REPORT.md](../../qa/ADMIN-THEME-B/REPORT.md).

ADMIN-UI THEME-OPTIONS · 20 December 2026 · docs only, nothing under `src/` changed.

The owner approved the Overview layout ("yes it's perfect") and asked for one change: "the theme is too dark, we need something lighter, brighter". That can mean a light theme or a less heavy dark one, so here are three complete options. Each has exactly the same layout, content and sidebar as the approved [overview.html](overview.html); only the colours change. The colours come from the storefront: navy ink `#0A1B3D`, Jojo blue `#1E5FD0`, the navy sections `#0E2A5C` → `#0A1B3D`, logo green `#78C030` and muted `#5C6E8C`.

Each file has a small "Theme" switch in the header to jump between options, and the phone layout below 820 px. Add `#rail` to the address to see the collapsed sidebar.

## The three options

| Option | What it is | 1440 × 900 | 390 × 844 |
|---|---|---|---|
| **A · Daylight**<br>[overview-daylight.html](overview-daylight.html) | A true light theme. Soft blue-grey page `#F3F6FA`, white cards with crisp 1 px borders `#D6DFEA` and a very soft shadow, deep navy text `#0A1B3D`, Jojo blue accent. The sidebar is white too, separated by a hairline. | [shot](../../qa/ADMIN-UI-THEMES/1440-overview-daylight.jpg) | [shot](../../qa/ADMIN-UI-THEMES/390-overview-daylight.jpg) |
| **B · Navy rail**<br>[overview-navy-rail.html](overview-navy-rail.html) | Daylight's content area, framed by a deep brand-navy sidebar (the storefront's navy band) with white text. The current page is a brighter blue with a logo-green marker. On phones the top bar is navy too. | [shot](../../qa/ADMIN-UI-THEMES/1440-overview-navy-rail.jpg) | [shot](../../qa/ADMIN-UI-THEMES/390-overview-navy-rail.jpg) |
| **C · Slate**<br>[overview-slate.html](overview-slate.html) | Still dark, but "less black". Navy-slate page `#131D33` and cards `#1B2742` instead of near-black `#0B0C0E` / `#121417`, brighter text `#F2F5FB`, and more vivid blues (`#7DB2FF` for links and figures, `#2F6FE0` for the button). | [shot](../../qa/ADMIN-UI-THEMES/1440-overview-slate.jpg) | [shot](../../qa/ADMIN-UI-THEMES/390-overview-slate.jpg) |

How A and B avoid the "washed-out white panels, weak text contrast" the owner rejected before:
- **Strong text.** Body text is 17:1 and muted text never drops below 5:1.
- **Clear edges.** Cards are separated from the page three ways: a tinted page, a visible 1 px border and a soft navy shadow. Field and switch borders reach 3:1.
- **Clear hierarchy.** Urgent queue tiles get a warm or rose wash and coloured borders. The one solid blue is the "on" switch and the selected range, and the money figure is in brand blue.

Status colours were re-picked for each background, not reused from the dark theme:

| Status | Daylight / Navy rail | Slate |
|---|---|---|
| To confirm (warning) | text `#8A5000` on `#FFF2D9`, border `#EDCB8C` | text `#FFCF78` on `#3E3424`, border `#6B5630` |
| Delivery failed (negative) | text `#BE2334` on `#FDE8EA`, border `#F2BCC3` | text `#FFA3AE` on `#4A2539`, border `#6E3650` |
| Preparing / info | text `#164AA8` on `#E5EDFB`, marks `#1E5FD0` | text `#B3D1FF` on `#213F72`, marks `#7DB2FF` |
| To collect (money) | figure `#1E5FD0` | figure `#7DB2FF` |
| Completed / up (positive) | text `#137A3A` on `#E2F4E8` | text `#72DB9E` on `#173B36` |
| Demo banner | warning text on `#FFF2D9`, border `#EDCB8C` | warning text on `#3E3424`, border `#6B5630` |

## Recommendation

**B · Navy rail.** Chosen: B · Navy rail (20 Dec 2026).

1. **It answers the complaint fully.** The working area, where staff read numbers all day, is a true light theme: the same tokens as Daylight. It is clearly "lighter, brighter", not a softer dark.
2. **It still looks like Jojo Usafi.** A plain white app with a white sidebar (A) is clean but generic. The navy rail is the storefront's own navy band and holds the logo, so the brand frames the workspace. It also gives the page a strong edge, which helps avoid the "washed-out" look the owner disliked.
3. **Navigation and work stay apart.** Navy holds "where am I" and white holds "what needs doing". The current page (bright blue, green marker) can't be missed.
4. **Easy to change later.** B differs from A in only about 25 sidebar and phone-header tokens. If the owner later wants all-white, it's a token swap with no layout work.
5. **Better on the shop floor.** Dark screens are harder to read on cheap phones in daylight. Slate (C) is the safe fallback if the owner really meant "less black", but it stays a dark tool.

Watch-outs for B: the amber "To confirm" text is a deeper brown-amber (`#8A5000`) to pass AA on white, so it glows less than on the dark theme; that's intended. Product photos keep their light tile in every option.

## Chart tokens (for the chart worker)

Every option defines these on `:root`. The Daily trend chart and the KPI sparklines are left as dashed placeholders in each file, drawn with these tokens, so the chart worker can drop the new charts straight in. The pipeline and best-seller meters already use `--accent`, `--positive`, `--negative` and `--warning` on `--meter-track`.

| Variable | Meaning | A · Daylight | B · Navy rail | C · Slate |
|---|---|---|---|---|
| `--surface` | Chart card background | `#FFFFFF` | `#FFFFFF` | `#1B2742` |
| `--surface-2` | Plot area, tooltips' second layer | `#EEF2F8` | `#EEF2F8` | `#22304F` |
| `--border` | Card edges, dividers | `#D6DFEA` | `#D6DFEA` | `#2E3E62` |
| `--text` | Values, axis numbers that matter | `#0A1B3D` | `#0A1B3D` | `#F2F5FB` |
| `--muted` | Axis labels, captions | `#55688A` | `#55688A` | `#A6B4D0` |
| `--accent` | This period's series, highlights | `#1E5FD0` | `#1E5FD0` | `#7DB2FF` |
| `--accent-soft` | Area fills, hover bands | `#E5EDFB` | `#E5EDFB` | `#213F72` |
| `--compare` | Previous period (dashed line) | `#74849F` | `#74849F` | `#9AA8C4` |
| `--grid` | Grid lines | `#E4EAF2` | `#E4EAF2` | `#2B3A5C` |
| `--positive` | Up / good | `#137A3A` | `#137A3A` | `#72DB9E` |
| `--negative` | Down / failed | `#BE2334` | `#BE2334` | `#FFA3AE` |
| `--warning` | Needs attention | `#8A5000` | `#8A5000` | `#FFCF78` |

`--accent`, `--compare`, `--positive`, `--negative` and `--warning` all reach at least 3:1 against `--surface`, so lines and bars pass WCAG's non-text rule. `--grid` is deliberately faint and should never carry meaning on its own.

## Token sheets

All three files share one stylesheet; only the token block at the top differs. The tables list every token in that block.

### Which of today's tokens each one replaces

| Theme token | Replaces in `admin.css` / `kit.css` |
|---|---|
| `--page` | `--admin-page`, `--kit-page` |
| `--surface` | `--admin-surface`, `--admin-panel`, `--kit-surface` |
| `--surface-2` | `--admin-raised`, `--kit-raised`, `--kit-neutral-bg` |
| `--hover` | `--admin-hover`, `--kit-hover` |
| `--border` | `--admin-line`, `--kit-line` |
| `--border-strong` | `--admin-edge`, `--kit-edge` (fields, selects, switch outline, size chips) |
| `--text` | `--admin-ink`, `--kit-ink` (text only; see the switch-thumb note below) |
| `--text-2` | `--admin-secondary`, `--kit-secondary`, `--kit-neutral-fg` |
| `--muted` | `--admin-muted`, `--admin-subtle`, `--kit-muted` |
| `--accent` | `--admin-blue`, `--kit-accent`, `--kit-info-fg` (links, current, figures, chart series) |
| `--accent-strong` / `-hover` | `--admin-action` / `--admin-action-hover`, `--kit-action` |
| `--accent-soft` / `--accent-soft-text` / `--accent-ring` | `--admin-selected`, `--kit-info-bg` / the text on it / its 1 px ring |
| `--on-accent` | `#fff` on solid buttons and badges |
| `--focus` | the focus ring (today `--admin-blue`) |
| `--positive`, `--positive-bg` | `--admin-good`, `--admin-good-bg`, `--kit-success-*` |
| `--negative`, `--negative-bg`, `--negative-border` | `--admin-bad`, `--admin-bad-bg`, `--kit-danger-*`; border is new |
| `--warning`, `--warning-bg`, `--warning-border` | `--admin-warn`, `--admin-warn-bg`, `--kit-warning-*`; border is new |
| `--q-warn`, `--q-bad` | the wash on the urgent "Right now" tiles (new) |
| `--field`, `--track`, `--thumb`, `--meter-track` | input fill; switch track (hard-coded `#2a2d31` in kit.css today); switch thumb; meter track |
| `--photo-bg`, `--photo-border` | product photo tile (hard-coded today) |
| `--shadow-card`, `--shadow-pop`, `--glow` | `--admin-depth` (none today); tooltip/menu shadow; Spotlight edge colour (hard-coded in kit.css) |
| `--hdr-bg`, `--mh-*`, `--bn-bg` | desktop header, phone header, phone dock (all use `--admin-page` today) |
| `--sb-*`, `--tip-*`, `--sb-focus`, `--mh-focus` | the sidebar colours hard-coded in `admin.css` today (gradient, `#a2b0c2` headings, `#24374d` counts, `#a6cfff` rail counts, `#eef4ff` tooltip, avatar) |

### A · Daylight

| Group | Token | Value |
|---|---|---|
| Page and surfaces | `--page` · `--surface` · `--surface-2` · `--hover` | `#F3F6FA` · `#FFFFFF` · `#EEF2F8` · `#F5F8FC` |
| Borders | `--border` · `--border-strong` | `#D6DFEA` · `#8392AA` |
| Text levels | `--text` · `--text-2` · `--muted` | `#0A1B3D` · `#33476A` · `#55688A` |
| Accent | `--accent` · `--accent-strong` · `--accent-strong-hover` · `--on-accent` | `#1E5FD0` · `#1E5FD0` · `#184FB2` · `#FFFFFF` |
| Accent soft | `--accent-soft` · `--accent-soft-text` · `--accent-ring` | `#E5EDFB` · `#164AA8` · `rgb(30 95 208 / 24%)` |
| Focus ring | `--focus` (2 px, 3 px offset) | `#1E5FD0` |
| Charts | `--compare` · `--grid` | `#74849F` · `#E4EAF2` |
| Positive | `--positive` · `--positive-bg` | `#137A3A` · `#E2F4E8` |
| Negative | `--negative` · `--negative-bg` · `--negative-border` | `#BE2334` · `#FDE8EA` · `#F2BCC3` |
| Warning | `--warning` · `--warning-bg` · `--warning-border` | `#8A5000` · `#FFF2D9` · `#EDCB8C` |
| Urgent tiles | `--q-warn` · `--q-bad` | `linear-gradient(155deg, #FFF4E0, #FFFFFF 62%)` · `linear-gradient(155deg, #FFEDEF, #FFFFFF 62%)` |
| Controls | `--field` · `--track` · `--thumb` · `--meter-track` | `#FFFFFF` · `#CCD5E1` · `#FFFFFF` · `#E6ECF3` |
| Photos | `--photo-bg` · `--photo-border` | `#F1F4F8` · `#E1E7EF` |
| Shadows | `--shadow-card` | `0 1px 2px rgb(10 27 61 / 6%), 0 6px 18px -10px rgb(10 27 61 / 20%)` |
| | `--shadow-pop` · `--glow` | `0 14px 32px -8px rgb(10 27 61 / 26%)` · `rgb(30 95 208 / 45%)` |
| Header and phone | `--hdr-bg` · `--mh-bg` · `--mh-text` · `--mh-line` · `--mh-btn-border` · `--bn-bg` | `rgb(243 246 250 / 94%)` · same · `#0A1B3D` · `#D6DFEA` · `#C4CFDD` · `#FFFFFF` |
| | `--mh-av-bg` · `--mh-av-text` · `--mh-av-border` · `--mh-focus` | `#E5EDFB` · `#164AA8` · `#B7CAEE` · `#1E5FD0` |
| Sidebar | `--sb-bg` · `--sb-solid` · `--sb-border` · `--sb-line` | `#FFFFFF` · `#FFFFFF` · `#D6DFEA` · `#E3E9F1` |
| | `--sb-text` · `--sb-text-2` · `--sb-head` · `--sb-icon` | `#0A1B3D` · `#33476A` · `#55688A` · `#55688A` |
| | `--sb-hover` · `--sb-hover-text` | `#EEF3FA` · `#0A1B3D` |
| | `--sb-cur-bg` · `--sb-cur-text` · `--sb-cur-icon` · `--sb-cur-ring` · `--sb-cur-bar` | `#E5EDFB` · `#0E3A86` · `#1E5FD0` · `rgb(30 95 208 / 22%)` · `#1E5FD0` |
| | `--sb-cnt-bg` · `--sb-cnt-text` · `--sb-tree` · `--sb-tg-border` · `--sb-tg-bg` | `#1E5FD0` · `#FFFFFF` · `#D6DFEA` · `#D6DFEA` · `#F7F9FC` |
| | `--sb-av-bg` · `--sb-av-text` · `--sb-av-border` · `--sb-focus` | `#E5EDFB` · `#164AA8` · `#B7CAEE` · `#1E5FD0` |
| | `--sb-brand-1` · `--sb-brand-2` · `--sb-brand-sub` | `#1E5FD0` (JOJO) · `#3D7A16` (USAFI) · `#55688A` |
| Rail tooltip | `--tip-bg` · `--tip-text` | `#0A1B3D` · `#FFFFFF` |

### B · Navy rail

**Content tokens are identical to A** (page, surfaces, borders, text, accent, focus, charts, status, controls, photos, shadows, desktop header, phone dock). Only the sidebar and the phone header change:

| Group | Token | Value |
|---|---|---|
| Phone header | `--mh-bg` · `--mh-text` · `--mh-line` · `--mh-btn-border` | `#0E2A5C` · `#FFFFFF` · `#0A1B3D` · `rgb(255 255 255 / 24%)` |
| | `--mh-av-bg` · `--mh-av-text` · `--mh-av-border` · `--mh-focus` | `#1E5FD0` · `#FFFFFF` · `rgb(255 255 255 / 32%)` · `#FFFFFF` |
| Sidebar | `--sb-bg` | `linear-gradient(170deg, #12336B 0%, #0E2A5C 32%, #0A1F45 72%, #0A1B3D 100%)` |
| | `--sb-solid` · `--sb-border` · `--sb-line` | `#0E2A5C` · `#0A1B3D` · `rgb(255 255 255 / 10%)` |
| | `--sb-text` · `--sb-text-2` · `--sb-head` · `--sb-icon` | `#FFFFFF` · `#D6E3F5` · `#A9C1E4` · `#A9C1E4` |
| | `--sb-hover` · `--sb-hover-text` | `rgb(255 255 255 / 9%)` · `#FFFFFF` |
| | `--sb-cur-bg` | `linear-gradient(110deg, #2559B5, #1D4A99)` |
| | `--sb-cur-text` · `--sb-cur-icon` · `--sb-cur-ring` · `--sb-cur-bar` | `#FFFFFF` · `#FFFFFF` · `rgb(255 255 255 / 16%)` · `#8CD155` (logo green) |
| | `--sb-cnt-bg` · `--sb-cnt-text` · `--sb-tree` · `--sb-tg-border` · `--sb-tg-bg` | `#E3ECFA` · `#0A1B3D` · `rgb(255 255 255 / 16%)` · `rgb(255 255 255 / 18%)` · `rgb(255 255 255 / 5%)` |
| | `--sb-av-bg` · `--sb-av-text` · `--sb-av-border` · `--sb-focus` | `#1E5FD0` · `#FFFFFF` · `rgb(255 255 255 / 30%)` · `#FFFFFF` |
| | `--sb-brand-1` · `--sb-brand-2` · `--sb-brand-sub` | `#FFFFFF` (JOJO) · `#9BD36A` (USAFI) · `#A9C1E4` |
| Rail tooltip | `--tip-bg` · `--tip-text` | `#FFFFFF` · `#0A1B3D` |

### C · Slate

| Group | Token | Value |
|---|---|---|
| Page and surfaces | `--page` · `--surface` · `--surface-2` · `--hover` | `#131D33` · `#1B2742` · `#22304F` · `#24345A` |
| Borders | `--border` · `--border-strong` | `#2E3E62` · `#6B80A8` |
| Text levels | `--text` · `--text-2` · `--muted` | `#F2F5FB` · `#CAD5EA` · `#A6B4D0` |
| Accent | `--accent` · `--accent-strong` · `--accent-strong-hover` · `--on-accent` | `#7DB2FF` · `#2F6FE0` · `#2865D8` · `#FFFFFF` |
| Accent soft | `--accent-soft` · `--accent-soft-text` · `--accent-ring` | `#213F72` · `#B3D1FF` · `rgb(125 178 255 / 32%)` |
| Focus ring | `--focus` | `#8EBEFF` |
| Charts | `--compare` · `--grid` | `#9AA8C4` · `#2B3A5C` |
| Positive | `--positive` · `--positive-bg` | `#72DB9E` · `#173B36` |
| Negative | `--negative` · `--negative-bg` · `--negative-border` | `#FFA3AE` · `#4A2539` · `#6E3650` |
| Warning | `--warning` · `--warning-bg` · `--warning-border` | `#FFCF78` · `#3E3424` · `#6B5630` |
| Urgent tiles | `--q-warn` · `--q-bad` | `linear-gradient(155deg, #3A3124, #1B2742 62%)` · `linear-gradient(155deg, #432538, #1B2742 62%)` |
| Controls | `--field` · `--track` · `--thumb` · `--meter-track` | `#16223B` · `#3A4A6E` · `#F2F5FB` · `#2A3859` |
| Photos | `--photo-bg` · `--photo-border` | `#EEF2F7` · `#EEF2F7` |
| Shadows | `--shadow-card` | `0 1px 2px rgb(4 10 24 / 35%), 0 8px 22px -12px rgb(4 10 24 / 65%)` |
| | `--shadow-pop` · `--glow` | `0 14px 32px -8px rgb(4 10 24 / 70%)` · `rgb(125 178 255 / 60%)` |
| Header and phone | `--hdr-bg` · `--mh-bg` · `--mh-text` · `--mh-line` · `--mh-btn-border` · `--bn-bg` | `rgb(19 29 51 / 92%)` · `rgb(19 29 51 / 94%)` · `#F2F5FB` · `#2E3E62` · `#3A4C74` · `#17233D` |
| | `--mh-av-bg` · `--mh-av-text` · `--mh-av-border` · `--mh-focus` | `#2A4A80` · `#E3EEFF` · `rgb(125 178 255 / 35%)` · `#8EBEFF` |
| Sidebar | `--sb-bg` | `linear-gradient(165deg, #1B2D52 0%, #16264A 40%, #132140 100%)` |
| | `--sb-solid` · `--sb-border` · `--sb-line` | `#16264A` · `#2E3E62` · `#2A3A5E` |
| | `--sb-text` · `--sb-text-2` · `--sb-head` · `--sb-icon` | `#F2F5FB` · `#CAD5EA` · `#A6B8DA` · `#A6B8DA` |
| | `--sb-hover` · `--sb-hover-text` | `#24345A` · `#FFFFFF` |
| | `--sb-cur-bg` | `linear-gradient(110deg, #2A5298, #213F72)` |
| | `--sb-cur-text` · `--sb-cur-icon` · `--sb-cur-ring` · `--sb-cur-bar` | `#FFFFFF` · `#CFE2FF` · `rgb(125 178 255 / 30%)` · `#7DB2FF` |
| | `--sb-cnt-bg` · `--sb-cnt-text` · `--sb-tree` · `--sb-tg-border` · `--sb-tg-bg` | `#2F4C80` · `#E3EEFF` · `#2E3E62` · `#2E3E62` · `rgb(255 255 255 / 3%)` |
| | `--sb-av-bg` · `--sb-av-text` · `--sb-av-border` · `--sb-focus` | `#2A4A80` · `#E3EEFF` · `rgb(125 178 255 / 35%)` · `#8EBEFF` |
| | `--sb-brand-1` · `--sb-brand-2` · `--sb-brand-sub` | `#FFFFFF` (JOJO) · `#9BD36A` (USAFI) · `#A6B8DA` |
| Rail tooltip | `--tip-bg` · `--tip-text` | `#EEF4FF` · `#0A1B3D` |

## Contrast tables (WCAG AA)

These were computed with the WCAG 2.x relative-luminance formula from the exact token values. Text must reach **4.5:1**; borders, focus rings, switches and chart marks must reach **3:1**. **Every pair passes in all three options.** Gradients are checked against their lightest stop (the worst case).

### A · Daylight

| Pair | Colours | Ratio | Needs |
|---|---|---|---|
| Body text on cards | `#0A1B3D` on `#FFFFFF` | 16.98:1 | 4.5 |
| Body text on the page | `#0A1B3D` on `#F3F6FA` | 15.66:1 | 4.5 |
| Secondary text on cards | `#33476A` on `#FFFFFF` | 9.33:1 | 4.5 |
| Muted footnotes on cards | `#55688A` on `#FFFFFF` | 5.62:1 | 4.5 |
| Muted subtitles on the page | `#55688A` on `#F3F6FA` | 5.19:1 | 4.5 |
| Muted text on raised areas | `#55688A` on `#EEF2F8` | 5.01:1 | 4.5 |
| Links and accent text on cards | `#1E5FD0` on `#FFFFFF` | 5.83:1 | 4.5 |
| Links on the page | `#1E5FD0` on `#F3F6FA` | 5.38:1 | 4.5 |
| Primary button label | `#FFFFFF` on `#1E5FD0` | 5.83:1 | 4.5 |
| Primary button label, hover | `#FFFFFF` on `#184FB2` | 7.50:1 | 4.5 |
| Selected segment / info chip (Preparing) | `#164AA8` on `#E5EDFB` | 6.92:1 | 4.5 |
| To confirm chip and demo banner | `#8A5000` on `#FFF2D9` | 5.87:1 | 4.5 |
| To confirm label on its tile | `#8A5000` on `#FFFFFF` | 6.51:1 | 4.5 |
| Delivery failed chip / down badge | `#BE2334` on `#FDE8EA` | 5.15:1 | 4.5 |
| Delivery failed label on its tile | `#BE2334` on `#FFFFFF` | 6.04:1 | 4.5 |
| Completed chip / up badge | `#137A3A` on `#E2F4E8` | 4.74:1 | 4.5 |
| Neutral chip (No comparison yet) | `#33476A` on `#EEF2F8` | 8.31:1 | 4.5 |
| Sidebar links | `#33476A` on `#FFFFFF` | 9.33:1 | 4.5 |
| Sidebar section headings | `#55688A` on `#FFFFFF` | 5.62:1 | 4.5 |
| Sidebar current page | `#0E3A86` on `#E5EDFB` | 9.06:1 | 4.5 |
| Sidebar count badge | `#FFFFFF` on `#1E5FD0` | 5.83:1 | 4.5 |
| Rail tooltip | `#FFFFFF` on `#0A1B3D` | 16.98:1 | 4.5 |
| Focus ring on cards / on the page | `#1E5FD0` on `#FFFFFF` / `#F3F6FA` | 5.83 / 5.38:1 | 3 |
| Field, select and switch borders | `#8392AA` on `#FFFFFF` | 3.15:1 | 3 |
| Switch on / chart series | `#1E5FD0` on `#FFFFFF` | 5.83:1 | 3 |
| Compare (previous period) line | `#74849F` on `#FFFFFF` | 3.79:1 | 3 |
| Meter fill on its track | `#1E5FD0` on `#E6ECF3` | 4.90:1 | 3 |
| Warning meter fill on its track | `#8A5000` on `#E6ECF3` | 5.47:1 | 3 |

### B · Navy rail

The content pairs are the same as A: every row above from "Body text on cards" to "Neutral chip", plus the focus, border, switch, compare and meter rows. The sidebar and phone header differ:

| Pair | Colours | Ratio | Needs |
|---|---|---|---|
| Sidebar links (lightest stop) | `#D6E3F5` on `#12336B` | 9.44:1 | 4.5 |
| Sidebar links (darkest stop) | `#D6E3F5` on `#0A1B3D` | 13.07:1 | 4.5 |
| Sidebar section headings | `#A9C1E4` on `#12336B` | 6.68:1 | 4.5 |
| Sidebar current page | `#FFFFFF` on `#2559B5` | 6.61:1 | 4.5 |
| Sidebar count badge | `#0A1B3D` on `#E3ECFA` | 14.26:1 | 4.5 |
| Rail tooltip | `#0A1B3D` on `#FFFFFF` | 16.98:1 | 4.5 |
| Phone header title | `#FFFFFF` on `#0E2A5C` | 13.96:1 | 4.5 |
| "USAFI" in the sidebar wordmark | `#9BD36A` on `#12336B` | 6.96:1 | 4.5 |

### C · Slate

| Pair | Colours | Ratio | Needs |
|---|---|---|---|
| Body text on cards | `#F2F5FB` on `#1B2742` | 13.59:1 | 4.5 |
| Body text on the page | `#F2F5FB` on `#131D33` | 15.37:1 | 4.5 |
| Secondary text on cards | `#CAD5EA` on `#1B2742` | 10.04:1 | 4.5 |
| Muted footnotes on cards | `#A6B4D0` on `#1B2742` | 7.11:1 | 4.5 |
| Muted subtitles on the page | `#A6B4D0` on `#131D33` | 8.04:1 | 4.5 |
| Muted text on raised areas | `#A6B4D0` on `#22304F` | 6.27:1 | 4.5 |
| Links and accent text on cards | `#7DB2FF` on `#1B2742` | 6.84:1 | 4.5 |
| Links on the page | `#7DB2FF` on `#131D33` | 7.74:1 | 4.5 |
| Primary button label | `#FFFFFF` on `#2F6FE0` | 4.70:1 | 4.5 |
| Primary button label, hover | `#FFFFFF` on `#2865D8` | 5.33:1 | 4.5 |
| Selected segment / info chip (Preparing) | `#B3D1FF` on `#213F72` | 6.68:1 | 4.5 |
| To confirm chip and demo banner | `#FFCF78` on `#3E3424` | 8.39:1 | 4.5 |
| To confirm label on its tile | `#FFCF78` on `#1B2742` | 10.21:1 | 4.5 |
| Delivery failed chip / down badge | `#FFA3AE` on `#4A2539` | 6.87:1 | 4.5 |
| Delivery failed label on its tile | `#FFA3AE` on `#1B2742` | 7.84:1 | 4.5 |
| Completed chip / up badge | `#72DB9E` on `#173B36` | 7.20:1 | 4.5 |
| Neutral chip (No comparison yet) | `#CAD5EA` on `#22304F` | 8.87:1 | 4.5 |
| Sidebar links (lightest stop) | `#CAD5EA` on `#1B2D52` | 9.21:1 | 4.5 |
| Sidebar section headings | `#A6B8DA` on `#1B2D52` | 6.79:1 | 4.5 |
| Sidebar current page | `#FFFFFF` on `#2A5298` | 7.61:1 | 4.5 |
| Sidebar count badge | `#E3EEFF` on `#2F4C80` | 7.27:1 | 4.5 |
| Rail tooltip | `#0A1B3D` on `#EEF4FF` | 15.37:1 | 4.5 |
| Focus ring on cards / on the page | `#8EBEFF` on `#1B2742` / `#131D33` | 7.74 / 8.76:1 | 3 |
| Field, select and switch borders | `#6B80A8` on `#1B2742` | 3.73:1 | 3 |
| Switch on / chart series fill | `#2F6FE0` on `#1B2742` | 3.16:1 | 3 |
| Compare (previous period) line | `#9AA8C4` on `#1B2742` | 6.20:1 | 3 |
| Meter fill on its track | `#7DB2FF` on `#2A3859` | 5.36:1 | 3 |
| Warning meter fill on its track | `#FFCF78` on `#2A3859` | 7.99:1 | 3 |

## Notes for the people who build this

- **The switch thumb needs its own token.** `kit.css` paints the SquishSwitch thumb with `--kit-ink`. In a light theme the ink is navy, so the thumb would turn navy on a blue track. Use `--thumb` (white in A and B). The switch-off track is hard-coded `#2a2d31` in `kit.css` and becomes `--track`.
- **`color-scheme: dark` is fixed on `.admin-root`** (`admin.css`). For A and B it must follow the theme (`light`); otherwise form controls and scrollbars stay dark.
- **Hard-coded sidebar colours** in `admin.css` all become `--sb-*` tokens:
  - the sidebar gradient;
  - `#a2b0c2` section headings and `#9cacc1` icons;
  - `#24374d` / `#c9e2ff` counts and `#a6cfff` rail counts;
  - the `#eef4ff` tooltip and the `#203449` avatar.
- **The Tailwind remaps** (`--color-slate-*`, `--color-brand-*`, `--color-rose-*`…) at the top of `admin.css` point at the dark tokens. They need the same swap, or older components will keep dark-theme colours.
- **Spotlight edge light:** `kit.css` hard-codes `rgb(139 188 255 / 55%)`; read `--glow` instead (it is a stronger Jojo blue on light themes).
- **Unchanged from the approved design:** the animated Pattern Waves background stays off the working screens, product photo tiles keep a light backdrop in every theme, and the "Theme" switch in the header is mockup-only.
- **Screenshots:** [`docs/qa/ADMIN-UI-THEMES/`](../../qa/ADMIN-UI-THEMES/) has full-page JPEGs at 1440 × 900 and 390 × 844. They were taken with reduced motion, with the phone dock pinned to the end of the page in the capture.
