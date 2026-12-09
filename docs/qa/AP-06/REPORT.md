# AP-06 - keyboard and accessibility audit
Production baseline 2284236; final application 997c46d. EN/SW, 390/1440px, signed out; real catalogue, browser-local cart. No database writes, order submission or deployments; only hash-reviewed read-only quote and invalid-phone tracking actions allowed.
Axe-core 4.11.1: WCAG 2.0/2.1/2.2 A/AA tags, 64 states before + 64 after; includes every distinct footer destination (contact, delivery anchor, ordering anchor). Controls inventoried; repeated cards use representative keyboard actions. This is not a literal activation of every catalogue link.
Screen-reader evidence: Chromium accessibility tree, names/roles/errors and live-region mutation records. No spoken NVDA/JAWS/VoiceOver session or physical-device claim; manual AT verification remains required. Axe incomplete checks are retained, not counted as passes.
Ratings /10: start at 9 pending spoken AT; subtract 2 for remaining axe failures, 2 for filter/add focus loss, 1 for missing count/cart announcements or the original skip defect. Node counts below sum all four viewport/locale variants (repeated instances, not unique issues).

| Page/state | Rating before/after | Axe failing nodes before/after |
|---|---:|---:|
| home | 6 / 9 | 2 / 0 |
| shop | 4 / 5 | 420 / 406 |
| filtered | 4 / 5 | 100 / 86 |
| empty-results | 4 / 7 | 14 / 0 |
| category | 4 / 5 | 170 / 156 |
| product | 4 / 4 | 60 / 18 |
| cart-empty | 7 / 9 | 2 / 0 |
| cart-filled | 6 / 8 | 2 / 0 |
| drawer | 6 / 6 | 2 / 2 |
| checkout | 7 / 9 | 22 / 0 |
| track-invalid | 7 / 9 | 6 / 0 |
| 404 | 7 / 9 | 2 / 0 |
| language-gate | 7 / 9 | 4 / 0 |
| contact | 7 / 9 | 2 / 0 |
| delivery | 7 / 9 | 2 / 0 |
| ordering | 7 / 9 | 1 / 0 |

Total axe failing nodes: 811 -> 668. All remaining automated findings are color-contrast in protected ProductCard.tsx or CartDrawer.tsx. [Before](before-axe.json), [after](after-axe.json), [exact nodes/ratios](after-issues.json).
Keyboard: all 21 activation steps completed in 4/4 journeys, ending on the focused Place order button without activating it; initial skip focus failed 4/4, now main receives focus 4/4. Gate/drawer trap, Enter/Space, arrow sort, Escape return, checkout typing/payment verified. Remaining filter/add focus loss means the overall journey is NOT an accessibility pass.
[Keyboard records](after-keyboard.json) retain every Tab stop, focus styles, dimensions and live mutations; [EN](after-keyboard-en.jpg)/[SW](after-keyboard-sw.jpg) show the final focus stop. The failed initial harness selectors were corrected and their partial results replaced.
Supplementary [checks](states.json): mobile menu trap/Escape return, keyboard search to empty results, footer motion toggle, invalid lookup, associated error and delayed loader semantics pass in all applicable variants.
Announcements: result-count region updates once per tested filter change in EN/SW; tracking errors expose role=alert and phone aria-invalid/describedby. Delayed tracking has localized status text; decorative Lattice has aria-hidden=true/no status role. Spoken timing/spam cannot be certified from DOM observations.
Targets: axe target-size has zero violations in the matrix; every inventoried visible mobile button is at least 44x44. Primary CTA links use >=44px boxes; native radio inputs are paired with large clickable labels. Inline links/repeated stretched-card targets still need manual AT/device review.
Fixes committed: 4ec9825 darkens owned labels/hints and language controls; 4857529 adds main tabindex=-1 and a solid 2px focus outline; 5785ef4 adds atomic polite shop counts; 997c46d links the invalid tracking phone to help/error text. No new translations or dependencies.
Frontend UI-18/19: FilterTabs.tsx -> RubberSegment disabled={busy} drops focus to BODY after selection; preserve the focused radio while busy (guard activation) or restore the selected radio after the transition.
Frontend UI-18/19: AddToCartControl.tsx quantity===0 button is replaced, dropping focus to BODY; restore focus to the new quantity control and keep one persistent, localized polite status containing product name + quantity. First-add currently mounts only a bare-number live region.
Frontend UI-18/19: Header.tsx [data-qa-anchor=cart] name omits the count; CartDrawer.tsx quantity span has no live semantics and its delivery note is 2.63:1. Coordinate one contextual cart announcement, avoid duplicates from background product controls, and change the note from slate-400 to slate-600.
Design Critic UX-06: ProductCard.tsx currency text slate-400 is 2.63:1, pack-size slate-500 on slate-100 is 4.34:1; use slate-600 (>=4.5:1) for both. Related cards account for remaining Product page failures. Exact elements are in after-issues.json.
Gates: production build, lint, tsc --noEmit -p ., vitest, i18n:check, diff --check and SEO-03 PASS ([logs](gates.json)); all named protected files unchanged. Owned server stopped; port 3016 verified free ([check](cleanup.txt)).
