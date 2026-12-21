# Clean admin page loading

The old page stayed half visible, and a separate background behind the label cut a strip across it. When the next page started arriving, a second loading screen took over.

Now one loader stays centred through both stages. After a 120 ms wait, the old page fades fully to the theme background. Only then does the loader appear. It fades away before the new page fades in at the top. Reduced motion uses 90 ms fades. After 12 seconds the loader gives way to the reload option.

## Customer detail before and after

Each number links to a screenshot. It counts pixels inside the workspace that differed from the theme background, excluding the lattice and its label. A clean frame scores **0**. Customer and account text was masked for the screenshots.

| Width and sidebar preference | Waiting for the page, before → after | Page arriving, before → after |
| --- | ---: | ---: |
| 1440 expanded | [844,638](before-1440-expanded-pending.png) → [0](after-1440-expanded-pending.png) | [607,592](before-1440-expanded-stream.png) → [0](after-1440-expanded-stream.png) |
| 1440 collapsed | [1,003,554](before-1440-collapsed-pending.png) → [0](after-1440-collapsed-pending.png) | [724,937](before-1440-collapsed-stream.png) → [0](after-1440-collapsed-stream.png) |
| 390 expanded | [230,516](before-390-expanded-pending.png) → [0](after-390-expanded-pending.png) | [188,197](before-390-expanded-stream.png) → [0](after-390-expanded-stream.png) |
| 390 collapsed | [230,516](before-390-collapsed-pending.png) → [0](after-390-collapsed-pending.png) | [188,197](before-390-collapsed-stream.png) → [0](after-390-collapsed-stream.png) |

## Local verification

Playwright ran Chromium as the local Owner in English and Kiswahili at 390, 768, 1440 and 2560 px. Both sidebar settings were tested. At the two smaller widths the app shows mobile navigation for either setting.

- All 48 trips from Customers to a customer, Orders to an order and Overview to Reports passed, plus one forced 12-second wait. The reload option and lattice never overlapped.
- Across 22,734 animation frames, header and navigation movement peaked at **0 px**. In all 19,506 frames showing the loader, it was centred exactly, with one label, a fully opaque background and no old page at any of 25 sampled points. Every destination started at the top.
- In 81 mid-load captures, all 86,905,275 checked pixels matched the theme. All 32 cached Back trips took 16–54 ms and showed no loader.
- Typecheck, build and 1,461 unit tests passed. ESLint reported 12 warnings in unchanged files and no errors.

[Before measurements](before.json) · [After measurements](after.json) · [Browser check](verify.mjs) · [Local delay helper](slow-navigation.cjs)

## Repeat locally

Use the existing local proof accounts and data. From the project root in PowerShell, run the following with local Supabase running. The helper slows real local reads. The browser check also holds the first response for Customers and Reports to exercise the handoff.

```powershell
. ./scripts/dev/Use-LocalSupabase.ps1
if ($env:NEXT_PUBLIC_SUPABASE_URL -notmatch '^http://(127\.0\.0\.1|localhost):54321/?$') { throw 'Local Supabase required' }
$env:APP_ENV = 'staging'
$env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:34187'
npm run build
if ($LASTEXITCODE) { throw 'Build failed' }
$server = Start-Process node -WindowStyle Hidden -PassThru -ArgumentList '--require ./docs/qa/ADMIN-LOADER-CLEAN/slow-navigation.cjs node_modules/next/dist/bin/next start -H 127.0.0.1 -p 34187'
try {
  Start-Sleep -Seconds 4
  if ($server.HasExited) { throw 'Local server failed' }
  node docs/qa/ADMIN-LOADER-CLEAN/verify.mjs
} finally {
  if (!$server.HasExited) { Stop-Process -Id $server.Id }
}
```
