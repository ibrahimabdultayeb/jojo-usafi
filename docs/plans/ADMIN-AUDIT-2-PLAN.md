# Admin audit + Super Admin design — work plan

*Lead, 19 December 2026. Sources (read-only): `Jojo Usafi admin audit.txt`, `Super Admin - preferred dashboard design and analytics.txt`.*

## Tasks and owners

| Task | Audit / plan items | Worker | Depends on | Status |
|---|---|---|---|---|
| ADM-THEME-3 — layered navy glass theme, readable labels, fixed sidebar toggle, Title Case page titles | 1, 5, 7, 16, 17, design brief | Accessibility & Performance | — | **done, merged** — layered navy + jade charts, 40 contrast pairs guarded (lowest muted label 5.14:1), toggle anchored, Title Case EN+SW |
| ADM-TOOLBAR — full-width search + filter dropdown (multi-filter, one sort) on every list; centred inventory numbers; keep search/filter/scroll on Back | 2, 4, 9 | Frontend | uses theme tokens | **done, merged** (reconciled with ADM-FIXES activity details) |
| ADM-PRODUCT-EDIT — simplified Edit Product (photo, price, stock, visibility first; details expandable) | 14 | Design Critic | uses theme tokens | **done, merged** — header + Photo / Price (incl. cost) / Stock / Website visibility cards; Description, Product details, Identifiers, Catalogue sync, History, Archive folded below |
| ADM-FIXES — sync timeout + honest status; staff "last seen"; activity log shows what changed; new zones start inactive | 8, 10, 12, 15 | QA | migration slot 20261220100000 | **done, merged; migration APPLIED to live 19 Dec**. 47 researched zones then loaded INACTIVE (51 total, 4 active) for Owner review |
| ADM-WEBSITE — logo upload; Website draft → preview → publish | 11, 13 | SEO Researcher | migration slot 20261220110000 | **done, merged; migration APPLIED to live 19 Dec**. Note: publish/logo write 2 activity entries (trigger + detailed) |
| ZONES-RESEARCH — Dar es Salaam areas, distance from Kariakoo, fee bands (proposal only; loaded inactive later) | 6 | Content | — | **done** — 50 areas, 5 bands (TSh 3,000 / 4,000 / 6,000 / 8,000 / 11,000); `docs/content/delivery-zones/`. Load as inactive after ADM-FIXES |
| DEMO-1 — removable demo orders/customers/stock/costs | Owner request (testing limit) | Backend | — | **done, LOADED on live 19 Dec**: 260 demo orders (JU-9xxxxx, channel 'demo'), 52 demo customers, demo stock + [DEMO] costs; ledger consistent. Remove: `powershell -NoProfile -File scripts/demo-data/lead.ps1 -Action Remove` |
| SYNC-CLARITY — check/sync show per-column breakdown (Sheet → shop, product data → Sheet, report columns), saved in history; demo stock never written to the Sheet | Owner Sheet test | QA | — | **done, merged** (no migration) |
| ANALYTICS-DATA — first-party events, funnel, sources/devices, searches, conversion RPCs | analytics plan | Backend | after DEMO-1; slot 20261220120000 | **done, merged; migration APPLIED to live 19 Dec** (7 staff-only reports; raw events unreadable; no persistent visitor id; searches stored only as shopping vocabulary). Tracking starts when the storefront code is deployed |
| ANALYTICS-UI — Overview "At a glance" sessions/conversion + Website journey report, filters | analytics plan | Accessibility & Performance | ANALYTICS-DATA + THEME-3 | to send |
| SF-REACTBITS — RubberSegment filters, StarBorder primary CTAs, AnimatedList dropdowns/menu (storefront) | Owner storefront items 7–9 | Accessibility & Performance | — | **done, merged** |
| SF-PRODUCT — sold-out photos normal, add-to-cart roll-out, distinct cards, best-seller tag placement, image quality, quantity GlideSelect | Owner storefront items 1–6 | Design Critic | — | running |
| FINAL QA — order, customer and report flows with demo data; full admin regression | testing limit | QA | everything above + demo data on live | to send |

## Coordination rules
- Theme worker owns `admin.css`, AdminShell and overview styles; everyone else styles only with `--admin-*` tokens in their own CSS modules.
- One migration per task in reserved timestamp slots; Lead reviews and applies each to the live database.
- Lead merges in order: theme → toolbar / product editor / fixes / website → analytics → final QA, then preview → production.

## Out of scope now
- Website-pictures comparison for Image Studio (audit follow-up) — later.
- Audit item 3 (106 missing images, e.g. EP14-A01) — waits for photos.
