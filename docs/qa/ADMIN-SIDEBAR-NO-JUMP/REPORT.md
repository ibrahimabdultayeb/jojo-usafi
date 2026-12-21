# Admin sidebar motion check

**Passed on 21 December 2026.** The largest vertical movement was **0 CSS px** across 1,398 samples in 42 collapse-and-expand runs. The tolerance was 0.5 px. This was an authenticated Chromium check on the local build with local Supabase.

[Collapse strip](collapse.png) · [Expand strip](expand.png) · [Playwright regression test](verify.mjs)

## What changed

The two sidebar layouts used different row spacing and removed the group headings in the narrow rail. The sidebar now uses the same links and group controls at both widths. The 44 px rows, 1 px gaps inside groups, heading boxes and scroll area stay in place. The labels and branch lines fade, the chevrons stay usable, and a count becomes a dot anchored to its icon. The logo retains its space and becomes inert while hidden. The avatar is 44 px in both states.

The local baseline was `98fe7080`, after merging `setup/granular-workspace-2026-12-09`. The changes in `52ef635e` and `ced3f509` cover `AdminShell.tsx`, `BranchedMenu.tsx`, `motion/GlideIndicator.tsx` and the shared `admin.css`. The active highlight now follows its row while the sidebar changes width.

## Before and after at 2560 × 1080

Each pair is **expanded → collapsed**. Local values are bounding-box centres measured down from the top of the Chromium viewport, in CSS pixels. The last column includes the reverse trip and intermediate frames. The owner's live readings are reproduced separately for context. No live site or live database was accessed. A dash means the owner supplied no reading. “Hidden” means there was no layout box in the old rail.

### Owner · English

| Target | Owner's live reading | Local before | Local after | Max vertical change after |
|---|---:|---:|---:|---:|
| Overview | 207 → 210 | 100 → 104 | 100 → 100 | 0 |
| Operations chevron | — | 150 → hidden | 150 → 150 | 0 |
| Orders | 296 → 270 | 196 → 169 | 196 → 196 | 0 |
| Order Issues | 338 → 316 | 241 → 218 | 241 → 241 | 0 |
| Products | 380 → 362 | 286 → 267 | 286 → 286 | 0 |
| Inventory | 422 → 409 | 331 → 316 | 331 → 331 | 0 |
| Customers | 464 → 455 | 376 → 365 | 376 → 376 | 0 |
| Reports | 507 → 500 | 421 → 414 | 421 → 421 | 0 |
| Management chevron | — | 475 → hidden | 475 → 475 | 0 |
| Delivery Zones | 600 → 561 | 521 → 479 | 521 → 521 | 0 |
| Catalogue Sync | 642 → 607 | 566 → 528 | 566 → 566 | 0 |
| Media Library | 684 → 653 | 611 → 577 | 611 → 611 | 0 |
| Team | 726 → 699 | 656 → 626 | 656 → 656 | 0 |
| Store Settings | 769 → 744 | 701 → 675 | 701 → 701 | 0 |
| Activity Log | 811 → 790 | 746 → 724 | 746 → 746 | 0 |
| Website | 853 → 836 | 791 → 773 | 791 → 791 | 0 |
| Toggle | — | 33.5 → 33.5 | 33.5 → 33.5 | 0 |
| Logo | — | 33.5 → hidden | 33.5 → 33.5 | 0 |
| Avatar | — | 1046 → 1046 | 1046 → 1046 | 0 |

### Order staff · English

| Target | Local before | Local after | Max vertical change after |
|---|---:|---:|---:|
| Overview | 100 → 104 | 100 → 100 | 0 |
| Operations chevron | 150 → hidden | 150 → 150 | 0 |
| Orders | 196 → 169 | 196 → 196 | 0 |
| Order Issues | 241 → 218 | 241 → 241 | 0 |
| Customers | 286 → 267 | 286 → 286 | 0 |
| Management chevron | 340 → hidden | 340 → 340 | 0 |
| Activity Log | 386 → 332 | 386 → 386 | 0 |
| Toggle | 33.5 → 33.5 | 33.5 → 33.5 | 0 |
| Logo | 33.5 → hidden | 33.5 → 33.5 | 0 |
| Avatar | 1046 → 1046 | 1046 → 1046 | 0 |

In both menus, grouped icons moved from X 66 to 36, Overview from 38 to 36 and the chevrons from 240 to 36. The toggle and avatar stayed at X 36. All measured widths and heights stayed constant.

## Browser evidence

Playwright signed in through Supabase Auth using existing local proof accounts. It checked the active profile and the exact set of 14 Owner or 5 order-staff links. The test measures the first style change, each browser animation frame and settled positions, including scroll offsets, row heights, badge placement, focusable group controls and highlight alignment. A normal transition needs at least three distinct intermediate sidebar widths in each direction.

The values below count distinct intermediate widths for **collapse / expand**. The 1024 px screen was 768 px high. The 1440 and 2560 px screens were 1080 px high.

| Signed-in role and language | 1024 | 1440 | 2560 | Max vertical change (px) |
|---|---:|---:|---:|---:|
| Owner · EN | 16 / 12 | 14 / 13 | 17 / 17 | 0 |
| Owner · SW | 17 / 17 | 16 / 17 | 17 / 17 | 0 |
| Order staff · EN | 17 / 17 | 17 / 17 | 17 / 17 | 0 |
| Order staff · SW | 17 / 17 | 17 / 17 | 17 / 17 | 0 |

- Reduced motion passed at all three widths for both roles and languages. No intermediate widths appeared.
- The 820, 1920 and 3440 px screens also passed with normal motion. At 390, 430, 768 and 819 px the sidebar is hidden by design. The bottom navigation and keyboard opening and closing of the menu sheet passed with the expected links.
- At 1024 × 620, the Owner's Website row was selected. The middle and bottom scroll positions survived both transitions. The top and bottom fades matched the remaining scroll distance, and Website was fully visible at the bottom. Order staff also passed with Activity Log selected.
- Keyboard checks covered Tab, Enter, Space and Escape, both group buttons and the account popover. Both local count badges were present. The test waits for the scroll fade to match the new viewport before clicking, after an initial run sampled the previous viewport's fade during resize.

The two strips use separate screenshots of the Owner's English sidebar. Each shows the start, 60, 120, 150, 180 and 240 ms, then the settled state. The browser's CSS transitions were paused and advanced for these captures only. The motion assertions ran at normal speed.

## Reproduction and checks

Use the existing local proof Owner and order-staff accounts, Playwright Chromium and the local Supabase stack. The test checks the app's connection policy and refuses a non-local target. It does not seed or reset accounts, orders or catalogue records.

```powershell
. ./scripts/dev/Use-LocalSupabase.ps1
$env:APP_ENV = 'staging'
$env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:34187'
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
$server = Start-Process node -ArgumentList 'node_modules/next/dist/bin/next start -H 127.0.0.1 -p 34187' -WindowStyle Hidden -PassThru
try {
  for ($i = 0; $i -lt 60; $i++) {
    if ($server.HasExited) { throw 'Local Next server exited' }
    if (Get-NetTCPConnection -LocalPort 34187 -State Listen -OwningProcess $server.Id -ErrorAction SilentlyContinue) { break }
    Start-Sleep -Milliseconds 500
  }
  if ($i -eq 60) { throw 'Local Next server did not start' }
  node docs/qa/ADMIN-SIDEBAR-NO-JUMP/verify.mjs --capture
  if ($LASTEXITCODE -ne 0) { throw 'Sidebar check failed' }
} finally {
  if (!$server.HasExited) { Stop-Process -Id $server.Id }
}
```

Omit `--capture` to run the assertions without replacing the strips. The tested app revision was `ced3f509`.

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed with 0 errors and 12 warnings in unchanged files |
| `npm run i18n:check` | Passed for 2,049 keys in English and Kiswahili |
| `npm test` | Passed all 1,348 tests in 137 files |
| `npm run build` | Passed using local Supabase |
| `node docs/qa/ADMIN-SIDEBAR-NO-JUMP/verify.mjs --capture` | Passed all 42 motion cases and the keyboard and mobile checks |

The background Next servers were stopped and the test port was checked. Browser coverage was limited to Chromium at emulated viewport sizes. No push or deployment was performed.
