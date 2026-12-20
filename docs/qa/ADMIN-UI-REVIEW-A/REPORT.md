# Admin kit A accessibility and performance review

**The five tiles now update with one median browser layout.** A repeat render with unchanged values produced zero layouts, zero tile mutations and zero animations. All five project checks passed. The next checks are a physical phone and a screen-reader listening session.

20 December 2026 · W2-REVIEW-A · Setup `6b745093` · Reviewed code `4b957b7c`

## Findings

| Issue | Severity | Fix | Evidence |
| --- | --- | --- | --- |
| Four working status icons forced layout on every frame, including below the fold. | High | Rotate the outer SVG with a transform. Render each counter strip as one text node, memoize the counters and tiles, and keep range changes in the five-tile section. | Disabling only the spinning marks in the original build took idle layouts from 43 to 0 in 700 ms. The table below uses the real animations. |
| Dragging a switch called the save handler before release. Escape could leave it changed. | High | Preview the drag using the pointer delta. Commit once on release and discard cancelled previews. | A 14-step drag originally made 14 geometry reads and started saving. The new drag made zero and Escape kept the initial state. |
| Forced colours erased the tracks and thumbs. The dark off track was only 1.25:1 against the raised card. | High | Use system-colour tracks, contrasting thumbs, dashed disabled outlines and chip borders in forced colours. Add a muted edge to the dark off track. | See the switch crops and contrast measurements. |
| A held key could start a second save. A second example switch could cancel the first save. | Medium | Ignore key repeat and keep each showcase timer local to its switch. | Held Enter past the save interval, then exercised two overlapping saves. |
| The pending message was both a description and a live update. One standalone money example said “TSh” twice. | Medium | Keep the ordinary description and a single separate status for saving. Hide only the duplicate visual unit. | Playwright inspected the switch attributes, status content and accessibility tree. |
| An info control interrupted the figure, stayed open on Tab and measured 28 × 28 px. | Medium | Put the disclosure after the summary in reading order, keep it visually at the top and close it on focus exit. Size the actual button to the target. | The focus sequence passed. A phone tap opened and closed the first hint. |
| Spotlight scheduled a new frame on every pointer event and read card bounds. | Medium | Keep the latest viewport point for a fixed gradient and cancel outstanding work on exit, preference change or unmount. | A burst of 81 pointer events went from 81 frame requests and one layout read to one request and zero reads. |
| Tile size containment disabled the shared row grid. In the first review build, figures were up to 22 px out of alignment. | Medium | Move width containment to the value area and reserve room for the actual info button. | At 1440 px all five values, badge rows and footnotes share their respective vertical positions in both ranges. |

## Phone performance

The test used Chromium on the signed-in production build of `/admin/kit` at 390 × 844 CSS px with touch emulation, normal motion and 4× CPU throttling. The real five-tile row stacks at this width. Playwright activated the range and equal-value buttons through their DOM click handlers. After one warm-up per action, seven samples per action alternated the order. Each 700 ms observation covered the full digit roll.

| Median per action | Changed before | Changed after | Equal before | Equal after |
| --- | ---: | ---: | ---: | ---: |
| Script time, ms | 17.77 | 7.75 | 14.44 | 2.63 |
| Layout passes | 43 | 1 | 44 | 0 |
| Style recalculations | 49 | 18 | 44 | 5 |
| Row geometry or computed style reads | 0 | 0 | 0 | 0 |
| Digit rolls | 14 | 14 | 0 | 0 |
| Row mutations | 56 | 42 | 0 | 0 |
| Row animations still active at 700 ms | 0 | 0 | 0 | 0 |

The browser counters are whole-page deltas for `ScriptDuration`, `LayoutCount` and `RecalcStyleCount`, including background work. The row measurements used wrappers around geometry and computed-style APIs, a mutation observer and CSS transition events. Script time ranged from 13.82–20.60 to 5.63–12.34 ms for a change and from 11.64–15.27 to 2.29–4.41 ms for unchanged values. The final row used 139 descendant elements, down from 299. These timings cover component updates. They do not measure page navigation.

A separate route-change probe held one requested edge frame back while a 1.2-second demo save was pending. Navigating to More cancelled both requests. The save callback never fired. Leaving the tile before paint also cancelled the frame. Touch and reduced motion scheduled no Spotlight work.

![Five aligned figures in the seven-day example](row-7.jpg)

[Compare the 30-day example](row-30.jpg)

## Accessibility and input

In Playwright’s accessibility tree the first article exposed the following sequence on the seven-day view.

```text
heading "Revenue collected" [level=3]
text: TSh 6.0M Down 9.6% on the previous 7 days
paragraph: Previous · TSh 6,667,200
button "About Revenue collected"
```

- The counter exposes one final value. The moving strips, duplicated visual prefix and decorative sparkline are hidden from assistive technology. The standalone sample reads “TSh 321,000” once. At 390 and 1440 px the settled digits matched the spoken numbers for both ranges.
- The chip tree contained the words New order, Preparing, Awaiting confirmation, Delivery failed and Completed. Every chip SVG was hidden and non-focusable. The changing sync message has its own status region.
- Tab moved from the equal-value control to the two About buttons and then Add 1,379. Opening a hint exposed its note. Escape and moving focus away closed it. Tiles, digits and marks never became tab stops. Buttons measured 48 × 48 px for hints and 50 × 48 px for switches at 390. Both responded to touch emulation.
- Space switched Compare off and Enter switched it back. The same control held focus while busy, rejected a second press, and retained its label and checked state until the simulated save finished. Disabled switches were skipped. The pending example stayed focusable. Its saving message comes from one persistent polite status, separate from the ordinary description. This verifies the announcement source. Actual speech still needs listening tests.
- The floating note temporarily overlaps part of the figure while open, as in the original design. It closes on Escape, focus exit or a tap outside.
- Reduced motion showed TSh 24.4M immediately, without a rolling transform, glowing edge, spinning arc, thumb spinner animation or settle pop. Forced colours kept a visible track, thumb position, disabled outline, tile border and status text. The screenshots below are Chromium emulation.
- All seven widths (390, 430, 768, 1024, 1440, 1920 and 3440 CSS px) had no horizontal page or component overflow. Hint and switch targets were at least 48 px through 768 and at least 44 px at larger widths.

| Evidence | Before | After |
| --- | --- | --- |
| Phone hint and focus | [28 px button](hint-before.jpg) | [48 px button](hint-after.jpg) |
| Pointer edge | [Original](spot-before.jpg) | [Batched](spot-after.jpg) |
| Forced colours | [Tile](tile-forced-before.jpg) · [Chips](chips-forced-before.jpg) | [Tile](tile-forced-after.jpg) · [Chips](chips-forced-after.jpg) |

**Switches in forced colours**

![Original switch controls with tracks missing](switches-forced-before.jpg)
![Corrected switch tracks, thumb positions and disabled outlines](switches-forced-after.jpg)

## Contrast

Computed Chromium foreground and background colours were converted to linear sRGB. Each ratio is (lighter relative luminance + 0.05) divided by (darker relative luminance + 0.05). All small text passed 4.5:1. The lowest result was 6.73:1 on the info tint. Text colours were unchanged. A dash means text sits directly on the surface.

| Text or control | Foreground | Own fill | On fill | On #121417 | On #181b1f |
| --- | --- | --- | ---: | ---: | ---: |
| Neutral chip | #bfc3c9 | #181b1f | 9.76 | 10.42 | 9.76 |
| Info chip | #8bbcff | #183150 | 6.73 | 9.43 | 8.83 |
| Warning chip | #e9c486 | #302719 | 8.89 | 11.16 | 10.45 |
| Danger chip | #f7a3aa | #321e23 | 8.01 | 9.47 | 8.86 |
| Success chip | #90d9a5 | #162a20 | 9.13 | 11.12 | 10.41 |
| Positive change | #90d9a5 | #162a20 | 9.13 | 11.12 | 10.41 |
| Negative or inverted adverse change | #f7a3aa | #321e23 | 8.01 | 9.47 | 8.86 |
| Flat change | #bfc3c9 | #181b1f | 9.76 | 10.42 | 9.76 |
| Tile label and hint copy | #bfc3c9 | — | — | 10.42 | 9.76 |
| Footnote, unit, hint icon, switch description and disabled label | #a1a7af | — | — | 7.61 | 7.13 |
| Figure and switch label | #edeef0 | — | — | 15.89 | 14.88 |
| 2 px focus outline | #8bbcff | — | — | 9.43 | 8.83 |
| Off track boundary | #a1a7af | — | — | 7.61 | 7.13 |
| On track | #2463c4 | — | — | 3.21 | 3.01 |

The outline and track comparisons use the 3:1 non-text threshold. The light thumb measured 11.92:1 on the off track and 4.95:1 on the on track.

## Verification and handoff

| Check on `4b957b7c` | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | Passed, 915 keys |
| `npm test` | Passed, 1,087 tests in 113 files |
| `npm run build` | Passed, 225 static pages generated |

The build reported two existing storefront warnings in `PdpAddBar.tsx:24` and `PhotoZoom.tsx:51`. Both files are outside this review.

The setup branch merged cleanly. Five commits cover counters and SVG rotation (`8ced6da3`), tiles and hints (`ee7164b1`), switches and overlapping demo saves (`e28126de`), high contrast (`4fe6f4c4`) and row alignment (`4b957b7c`). Edits are confined to the relevant components, helpers, tests, `kit.css` and `showcase/KitShowcase.tsx` under `src/components/admin/kit/`. The route guard and status glyph markup already worked. Kit B, other pages, the shell, shared admin stylesheet, dictionaries and notices were untouched.

Each build, server and test used `. ./scripts/dev/Use-LocalSupabase.ps1` with an exact host check for `http://127.0.0.1:54321`. The production servers ran on 127.0.0.1 port 3014. The signed-out request redirected to sign-in, and the disposable staff login worked without a password change. All switch saves used the showcase simulation. I stopped the servers by PID (58676, 12108 and 37528), checked the port and removed temporary scripts and logs. No push or deployment.

### Before rollout

Listen with NVDA and TalkBack or VoiceOver for one saving announcement per action, the correct TSh and percentage readings in both languages and clear hint navigation. Check real touch scrolling, horizontal drag cancellation, tap targets and animation smoothness on a lower-end phone. Confirm visibility with the staff member’s Windows contrast theme. Browser emulation cannot establish those results.
