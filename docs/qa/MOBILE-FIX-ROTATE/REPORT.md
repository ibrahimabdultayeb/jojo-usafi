# Keeping your place in Shop and Home

22 December · Group 2, items 8 and 9 · Local production build

## Changes

Shop keeps the open filter sheet and unfinished choices when the screen turns. The wide toolbar adds Brand using the same sheet. Back and Forward restore each list after its results arrive. If the browser reports no connection, the current results stay visible and Try Again repeats the requested change.

On touch screens, Shop follows the product near the middle of the screen. Home follows the section and shelf card. Shop By Need uses its existing stops and links. A new gesture cancels the pending correction. The sheet continues to use the shared page lock.

## Before and after

Both columns show the same action on local data. The blank offline screenshot records the browser error before the fix. The Home shelf was scrolled sideways to Softi.

| Check | What changed | Screenshots |
| --- | --- | --- |
| T1 · Draft at 768 → 1024, SW | The sheet stays open with Multix selected. | [Before](before-768-turned.png) · [After](after-768-turned.png) |
| T2 · Shop at 768 → 1024, SW | The 11th item, Bubbles Shower Gel Bubblegum, stays visible. | [Before](before-768-shop-side.png) · [After](after-768-shop-side.png) |
| H4 · Home at 390 → 844, EN | The shelf stays on Softi after turning the screen. | [Before](before-390-shelf-side.png) · [After](after-390-shelf-side.png) |
| T13 · Shop By Need at 768 → 1024, SW | Jikoni and its Kitchen link stay selected. | [Before](before-768-need-side.png) · [After](after-768-need-side.png) |
| S12 · Filters at 390, EN | Category comes before Sort and Brand. | [Before](before-390-order.png) · [After](after-390-order.png) |
| S12 · Back at 390, EN | The list returns to Bubbles at the original height. | [Before](before-390-back.png) · [After](after-390-back.png) |
| S6b · Offline at 390, EN | The category tap leaves products visible and offers Try Again. | [Before](before-390-offline.png) · [After](after-390-offline.png) |
| Desktop at 1440 × 900, EN | Brand opens the same sheet. | [Before](before-1440-desk.png) · [After](after-1440-desk.png) |
| Desktop at 1920 × 1080, SW | Chapa opens the same sheet. | [Before](before-1920-desk.png) · [After](after-1920-desk.png) |

## Local checks

At 768 × 1024, turning to landscape put the 11th Shop item 1,381 pixels above the screen before the fix. It now sits 185 pixels below the top. At 390 × 844, Back returned to 1,948 pixels down the list, exactly where the sheet opened. It previously went to the top.

- The [regression test](../../../tests/qa/mobile-rotate.mjs) ran against the production build on port 3402 with local Supabase. It covered portrait → landscape → portrait at 390 × 844, 430 × 932, 744 × 1133, 768 × 1024, 820 × 1180, 834 × 1194 and 1024 × 1366. All 28 runs passed across English, Kiswahili, normal motion and reduced motion.
- Checks covered open drafts, page lock and release, Shop, the Home shelf, Kitchen and its link, ordering steps and offline retry. At 768 × 1024 the test also checked product 46 and cancellation on new input. Back and Forward restored both list positions.
- A separate check retried Kitchen + lowest price first + Multix together at 768, 1024, 1440 and 1920 pixels. Forward restored 425 pixels on each. In the two desktop screenshot pairs only the new Brand control and its shadow changed pixels.
- Type checking, translation checks (2,517 keys), 1,694 unit tests and the build (225 pages) passed. ESLint had zero errors and 13 warnings in unchanged files. The local server was stopped after testing.

## Kiswahili for review

“Hakuna intaneti.” means “No connection.” The retry button reads “Jaribu Tena” (“Try Again”). Both are new Shop entries. The retry wording already appears elsewhere.

## Limits and next check

The checks use Chromium touch emulation and simulated disconnection. A physical iPhone, iPad and Android tablet still need a hands-on check with changing browser bars. A network that stops responding while the browser still reports it is online is outside the offline check.
