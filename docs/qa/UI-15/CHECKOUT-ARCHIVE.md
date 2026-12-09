# UI-15 — Truthful checkout outcomes

Status: **needs-review**. Completed implementation and offline/mock verification on 9 December 2026. No database writes or deployment.

## Outcome and commits

Setup fast-forwarded cleanly from 3c14922 to **cfd71ab565177cf9e1c92e93d0ca09986b173d60** on granular/jojo-frontend-c4b3e9. Status was clean after the merge. Content's 16 Kiswahili corrections are retained.

- **df0a59c — P1:** truthful attempt heading, status/alert choice, neutral styling, unit coverage and extended UI-07 browser assertions.
- **bddd4c4 — P2/P3:** uncertain saved-attempt recovery copy and consistent English cart terminology, with copy regressions.
- This final evidence commit adds the report, browser results and fresh screenshots.

CHECKOUT_UNCERTAIN, ATTEMPT_KEY_INVALID and ATTEMPT_CONFLICT now use checkout.attempt.needsCheckingTitle, role=status (polite announcement), and neutral brand styling. VALIDATION_ERROR and CHECKOUT_REJECTED retain checkout.basketProblem, role=alert and red error styling in the attempt feedback. Existing focus/scroll handling remains. No request, saved-key, retry, order-placement or storage semantics changed.

## Every changed string: old → new

| Locale / key | Old | New |
| --- | --- | --- |
| EN checkout.attempt.needsCheckingTitle | New key; these outcomes previously displayed checkout.basketProblem: “We could not complete that order” | Your order needs checking |
| SW checkout.attempt.needsCheckingTitle | New key; these outcomes previously displayed checkout.basketProblem: “Hatukuweza kukamilisha agizo hilo” | Agizo lako linahitaji kukaguliwa |
| EN checkout.attempt.recoveryBody | You have an order waiting for confirmation. Check it using the details you submitted, even if your basket or delivery options have changed. | Your earlier order may still be waiting for confirmation. Check it using the details you submitted, even if your cart or delivery options have changed. |
| SW checkout.attempt.recoveryBody | Una agizo linalosubiri uthibitisho. Likague kwa kutumia taarifa ulizotuma, hata kama kikapu chako au machaguo ya usafirishaji yamebadilika. | Agizo lako la awali huenda bado linasubiri uthibitisho. Likague kwa kutumia taarifa ulizotuma, hata kama kikapu chako au machaguo ya usafirishaji yamebadilika. |
| EN checkout.attempt.CHECKOUT_REJECTED | This request did not place an order. Review your basket and delivery details, then try again. | This request did not place an order. Review your cart and delivery details, then try again. |
| EN checkout.pricesUnavailable | We couldn’t check your basket right now. | We couldn’t check your cart right now. |
| EN checkout.fixBasket | Change my basket | Change my cart |

The four EN string values containing “basket” were checkout.attempt.CHECKOUT_REJECTED, checkout.attempt.recoveryBody, checkout.pricesUnavailable and checkout.fixBasket. All now say “cart”. Internal identifiers basketProblem and fixBasket remain stable; basketProblem's value never contained “basket”. A recursive dictionary-value test rejects any remaining English “basket”.

Only the first sentence of SW recoveryBody changes; Content's revised second sentence, usafirishaji, machaguo and kikapu chako are preserved. No SW cart terminology changed. checkout.basketProblem itself is unchanged in both languages.

## Changed source and harness

- src/views/CheckoutView.tsx — uses outcome-specific heading, role and colour.
- src/lib/commerce/attempt-presentation.ts — shared presentation decision; only validation/rejection claim failure.
- src/lib/commerce/attempt-client.test.ts — extends UI-07 tests with ten EN/SW code cases and two copy regressions.
- src/lib/i18n/dictionaries/en.ts and sw.ts — strings above.
- docs/qa/UI-07/check.mjs — ten new browser heading/role assertions, optional evidence output directory, saved JSON results.
- docs/qa/UI-15/ — this report, browser-results.json and eight fresh JPGs.

Lead's CheckoutView glyphs were compared against the merged base: **× = 1, — = 7, − = 1**, all unchanged. The component diff contains only the presentation changes.

## Reproduction and verification

Before changing application code, the extended browser test failed on CHECKOUT_UNCERTAIN:

> Actual: We could not complete that order
> Expected: Your order needs checking

The same test now passes. Each of the five codes is exercised in both EN and SW against the actual CheckoutView rendered with mocked actions. Every uncertain case also explicitly rejects the failure heading in its feedback box and requires role=status. The two definitive outcomes require the failure heading and role=alert.

Fresh checks on bddd4c4 and this evidence:

| Command | Result |
| --- | --- |
| npm run lint | PASS after removing an obsolete UI-14 scratch preview script |
| npx tsc --noEmit -p . | PASS |
| npx vitest run | PASS — 622 tests, 48 files |
| npm run i18n:check | PASS — 368 keys |
| npm run build | PASS — 220 generated pages |
| git diff --check | PASS |
| npx vitest run src/lib/commerce/attempt-client.test.ts | PASS — 44 tests |
| node docs/qa/UI-07/build-fixture.mjs | PASS |
| UI07_EVIDENCE_DIR=docs/qa/UI-15 node docs/qa/UI-07/check.mjs | PASS — 30 scenarios |

On PowerShell, set the evidence directory with `$env:UI07_EVIDENCE_DIR="docs/qa/UI-15"`, then run the node command. Generated UI-07 render files remain ignored. Logs are ignored under tmp/UI-15-*.log.

The first full lint run found three require-import violations in the temporary tmp/UI-14-render/serve.cjs left from the previous task. Removing that owned scratch file resolved lint; no product code or lint rules were weakened.

## Browser evidence

All 20 original UI-07 mocked scenarios were rerun, plus ten heading/role cases. Original coverage includes double submit, refresh after a mock commit, empty/changed cart, locale change, failed/zero-stock quote, correction with the same key, conflict recovery, deliberate new-order choice, unavailable storage, failed persistence, timeout after mock commit, invalid-key recovery and keyboard recovery. The mock verifies identical retry payloads, saved identity, one mock order, returned confirmation totals and cleanup only after confirmation.

Each language includes recovery-choice checks at **390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels**. All cases check page errors and horizontal document overflow. Reduced motion is enabled. This is not evidence of normal-motion animation or live server behaviour.

Eight fresh 390×900 JPGs, quality 70, all under 150 KB:

| Evidence | EN | SW |
| --- | --- | --- |
| Uncertain feedback | [37,742 bytes](uncertain-en.jpg) | [46,026 bytes](uncertain-sw.jpg) |
| Saved-attempt recovery | [39,178 bytes](recovery-en.jpg) | [42,090 bytes](recovery-sw.jpg) |
| Conflict choices | [45,112 bytes](conflict-en.jpg) | [49,462 bytes](conflict-sw.jpg) |
| Confirmation | [29,512 bytes](confirmation-en.jpg) | [31,373 bytes](confirmation-sw.jpg) |

Both new uncertain screenshots were visually inspected: the heading, preserved uncertainty message, recovery text and action are readable without clipping. The SW screenshot is open in Preview at http://127.0.0.1:4315/uncertain-sw.jpg.

## Limitations and next action

Evidence is unit/source testing plus a real browser rendering real components with isolated synthetic actions and session storage. No live checkout was submitted, no database was mutated and no authenticated end-to-end result is claimed. Production build prerendering reads the public catalogue.

Next: Lead review and integration of these commits. Live checkout verification belongs to the approved shared-data QA process; this change is not release approval.
