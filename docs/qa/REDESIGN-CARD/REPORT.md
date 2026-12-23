# Family card review · 23 December 2026

[Before and after at 390px](compact-comparison.png) · [Stock and cart states in Kiswahili](after-compact-360-sw.png)

The first three rows at 390px take **231px less space**. The compact photo is square. The 36px plus has a 44px target and opens the existing quantity control. Shoppers can change the count in place. At one, the minus becomes a bin so removal is explicit. The card keeps its height. Compact names reserve two lines and show an ellipsis when necessary. The link retains the full name and size.

| Viewport | Columns | Compact card | Height ÷ width | Screenshots |
|---|---:|---:|---:|---|
| 320px | 2 | 140 × 218 | 1.56 | [Before](before-compact-320.png) · [After](after-compact-320.png) |
| 360px | 3 | 104 × 179 | 1.72 | [Before](before-compact-360.png) · [After](after-compact-360.png) |
| 390px | 3 | 114 × 192 | 1.68 | [Before](before-compact-390.png) · [After](after-compact-390.png) |
| 1440px | 5 | 184 × 263 | 1.43 | [Before](before-compact-1440.png) · [After](after-compact-1440.png) |

The phone measurements use touch emulation. At 320px, three columns left only 91px per card. Two 44px targets would leave 3px for the quantity. The parent grid should cap the choice at two columns below 360px, as in the review page.

[Regular before](before-regular-390.png) · [Regular after](after-regular-390.png) · [List before](before-list-390.png) · [List after](after-list-390.png). Two visual revisions moved the quantity control clear of pack labels and the compact stock tags clear of bottle caps.

## Local evidence

Merged setup `02fbb5ea` at `e1531947`. Implementation `97d17174`, tested revision `02a13730`. Ran `. ./scripts/dev/Use-LocalSupabase.ps1` and used port 3402 with the real 48 families and 95 sizes. No database writes.

- `node docs/qa/REDESIGN-CARD/check.mjs` at 320, 360, 390, 430, 820, 1180 and 1440px, then `--touch` through 1180px. All three densities, EN and SW, opening sizes, low and sold-out sizes, mixed carts and carts at stock limits. **14,976 card measurements across 7,728 rows** including singletons. Maximum vertical difference **0.029px** against 0.5px allowed for photo and pack bottoms, first name line, sizes, prices, controls and card edges.
- `node docs/qa/REDESIGN-CARD/interactions.mjs` passed keyboard focus, quantity changes, live-region text, stock limits, motion samples, reduced motion and 95 no-JavaScript destinations per language.
- `npm run typecheck`, `npm run i18n:check` (2,532 keys), `npm test` (1,813 tests) and `npm run lint` passed. All 17 lint warnings were outside the changed files. `npm run build` passed. Both local production requests to `/dev/family-card` (default and `?lang=sw&stock=1`) returned 404 with noindex and no cards. Port 3402 was stopped.

Shop and Home are unchanged. Integration remains with their owners. Chromium emulation only. No physical device, screen reader, authenticated checkout or analytics delivery test. No push or deployment.
