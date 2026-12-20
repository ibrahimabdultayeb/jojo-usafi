# ADM-MOTION A2 · Admin feedback and data motion

The build at `bc0a700d` passed five checks. Overview and Store Settings matched the setup screenshots pixel for pixel at both widths. Four of the ten comparisons had small differences, detailed below. This is local evidence only.

## Integration

Checkpoint `507055d3` saved the work before the audit. Merge `87d90146` brought in setup `436f5d55` and [the audit](../ADM-MOTION-R0/REPORT.md). Commits `642745d7` and `bc0a700d` applied the changes.

- In `src/components/admin/ui.tsx`, Button and PrimaryAction take `state="idle" | "busy" | "done" | "failed"`. Existing busy and submit-pending inputs still work. Busy actions retain focus and guard clicks, including keyboard activation. A completed request can immediately accept another click if allowed. SaveState fades between labels. Toggle moves its thumb and keeps the pending cue.
- Sheet uses a bottom grip below 820 px. Drag down faster than 0.5 px/ms or farther than 30% of the panel height to dismiss. The opening and closing animations use the shared slow/out and exit/in tokens. Wider screens keep a centred dialog. Keep Sheet mounted while changing open so the close animation can finish.
- In `src/components/ui/AnimatedList.tsx`, the existing children API keeps the original reveal, navigation and scroll handling. Opt into keyed rows with `items`, `getKey`, `exit` and `reorder`. Render the contents of each li or the cells of each tr for `as="tbody"`. Change `setKey` for a page change. Use stable item keys. During the 200 ms exit, filter out `[data-exiting]` in DOM assertions. Those rows also become inert and aria-hidden. Layout motion stops above 60 rows or under reduced motion. The other shared storefront controls are unchanged.
- In `src/components/admin/motion/`, CountTo interpolates from the current displayed value on each change. Both overview/KpiCard and overview/DashboardMotion's MetricNumber use it. Hidden tabs, offscreen values and reduced motion skip the tween. ChartDraw exports ChartLine for a clipped reveal and ChartBar for baseline growth with an optional index. Range keys replay the entrance. Chart path interpolation and dashboard-wide adoption remain for area F.
- AdminShell provides `useAdminToast()`. Call `toast({ message })` after confirmation. Optional retry and undo callbacks belong to the caller. Three notices are visible at once. Errors persist, and hover or focus pauses the success timer. ShopSettingsEditor uses the confirmed save response and the social-links button uses the shared feedback states. No write action or permission rule changed.

## Checks

| Command | Result |
| --- | --- |
| npm run typecheck | Passed after build |
| npx eslint src --quiet | Passed for application source |
| npm run i18n:check | 899 keys in sync across English and Kiswahili |
| npm test --silent | 1,041 tests passed |
| npm run build | Passed with existing warnings in PdpAddBar and PhotoZoom |

The first parallel typecheck and one fixture run raced removal of generated Next files. Both passed after building. The full repository lint command was not run. The session used local Supabase at `http://127.0.0.1:54321`. New terminals inherited a hosted URL. The build and authenticated checks used local credentials only. No hosted business writes were made during this work. No database reset, order change or settings submission was run for this verification.

## Browser evidence

The 28 JPEG strips show an isolated React fixture at 390 and 1440 px in standard and reduced motion. Frames are sampled at 0, 60, 120, 200 and 400 ms using a controlled clock. Examples include [pending](390-full-busy.jpg), [success](390-full-done.jpg), [failure](390-full-failed.jpg), [removal](1440-full-remove.jpg), [range change](1440-full-range-filter.jpg), [toast](390-full-toast.jpg), [swipe](390-full-swipe.jpg) and [reduced swipe](390-reduced-swipe.jpg).

Chromium assertions checked focus through busy, done and failed, duplicate keyboard activation, immediate exit markers on list and table rows, eventual removal, sheet dismissal and trigger focus restoration. Real-time fixture checks covered toast pause, expiry, persistent error and retry, busy Escape protection and focused sheet actions. Geometry passed at 390, 430, 768, 819, 820, 1024, 1440, 1920 and 3440 px. The 390 px real-time run used 4× CPU throttling. This was a functional check, not a frame-rate benchmark.

## Settled pixels

Local authenticated Chromium sessions opened the same five routes on the A2 build and the pre-A2 setup build with reduced motion, loaded fonts, network idle and 1.4 seconds to settle. Counts are pixels with any RGB channel different. Screenshots containing account or order details stay outside Git.

| Route | 390 × 844 | 1440 × 900 |
| --- | ---: | ---: |
| Overview | 0 | 0 |
| Orders | 2 | 18 |
| Order detail | 0 | 66 |
| Products | 0 | 18 |
| Store Settings | 0 | 0 |

Desktop Orders and Products differed only within x 21–62 and y 26–64. Order detail also differed lower on the page. The cause was not established. A separate earlier origin/main comparison encountered a missing orders.staff_note column on order detail and different page output. It cannot establish parity against main.

The authenticated run covered page reads only. Fixture saves and failures did not contact a backend. Next, verify a real save, failure and retry in an isolated authorised local QA run and inspect the remaining pixel differences before claiming exact whole-page parity.

## Follow-up · 20 December 2026

This comparison supersedes the earlier pixel figures and closes the save test above. The local setup branch fast-forwarded to `89a44848`. The tested application changes are in `f7d8f46d`. The reference is a fresh build from `8c4e1277` with A1 and without A2.

### Settled comparison

Both builds used the same local staff account, local database and order. Chromium loaded each route twice per build at 1440 × 900 and 390 × 844. Each capture waited for network idle, loaded fonts, visible image decoding and 1.4 seconds of settling. Reduced motion was enabled. Every RGB pixel was compared, with no masking or tolerance.

The original desktop corner differences are on the rounded sidebar toggle, beside the brand. The 18 coordinates from Orders and Products recurred **within one build** on a repeat capture. The lower Order detail differences fall on product image tiles. The old phone Orders pixels at (18,198) and (19,198) are on the search control edge. These locations and the repeat comparisons point to Chromium rasterisation of edges. There was no reproducible shift from a count, toast, button label or focus ring. No production CSS was changed to hide it.

Default Chromium counts below show cross-build changes in the first and second pair, then repeat differences within each build.

| View | Pair 1 | Pair 2 | A1 repeat | A2 repeat |
| --- | ---: | ---: | ---: | ---: |
| Desktop Overview | 0 | 0 | 0 | 0 |
| Desktop Orders | 0 | 0 | 0 | 0 |
| Desktop Order detail | 32 | 18 | 0 | 50 |
| Desktop Products | 0 | 19 | 0 | 19 |
| Desktop Settings | 0 | 18 | 18 | 0 |
| Phone Overview | 0 | 0 | 0 | 0 |
| Phone Orders | 0 | 0 | 0 | 0 |
| Phone Order detail | 0 | 0 | 0 | 0 |
| Phone Products | 5 | 0 | 0 | 5 |
| Phone Settings | 0 | 0 | 0 | 0 |

Every differing pixel also varied when recapturing one of the two builds. A second run used software rendering, one raster thread and full rasterisation (`--disable-gpu --num-raster-threads=1 --disable-partial-raster`). Both cross-build pairs had **0 changed pixels on all 10 screens**. Between passes a desktop Overview journey value changed by 137 pixels identically on both builds. It did not affect cross-build parity.

### Real Store Settings save

The local setup script reported `http://127.0.0.1:54321`. The local seed found both disposable accounts and skipped creation. No reset ran. The owner signed in through the application. The browser delayed each POST by 700 ms to capture the busy state and forwarded it unchanged. All responses came from the local server.

- [Server rejection](real-failed.jpg) showed busy then failed, kept focus on Save social links, preserved the invalid Instagram value and displayed the server's validation message with **Try Again**.
- [Retry](real-retry.jpg) submitted the corrected draft, returned focus to Save social links, reached done and showed **Settings Saved**. A fresh page load confirmed the corrected value persisted.
- [Ordinary save and restoration](real-save.jpg) saved the original Instagram value, showed busy then done and the success toast, and retained focus through label recovery. Reloading confirmed that Instagram, Facebook and TikTok all matched the initial values. The two successful local saves retain their normal audit history.

Each strip combines the actual button crop and toast crop from each state. The input and account details are excluded. The editor now reports server and connection failures through a dismissible error toast, retries the current draft and removes obsolete notices on resubmission or unmount. The shared button exposes its ref so retry can restore focus.

### Verification

Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (899 keys), `npm test --silent` (1,043 tests in 106 files) and `npm run build`. Build retained the existing PdpAddBar and PhotoZoom warnings. The temporary builds, local scripts, logs and account screenshots under `.a2/` were removed. No push or deployment.
