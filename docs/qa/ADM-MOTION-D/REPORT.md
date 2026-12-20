# Admin Order Motion · Area D

## Scope

Local setup branch `89a44848` was the integrated baseline. Only the six assigned order components and `orders-motion.css` changed in application code. No storefront, shared component, validation, authorization or database logic changes. No dependencies, push or deployment.

- **Order detail** uses GlideIndicator for the current step, a left-origin scale for completed steps, overlapping badge opacity and keyed text swaps. The marker moves between rows on phones. Less motion removes travel. Button feedback remains visible during refresh.
- **Server agreement** is required for success. The route already receives fresh data from server action revalidation. If those props disagree, request one refresh. If still stale, show failure with a read-only refresh retry. A rejected operation instead retries through the current validated control. The action guard prevents duplicate submission.
- **Order Issues** keeps the authorized server rows. RecordList has no issue row-exit or counter slot. The scoped issue list uses the same AdminToolbar, Pager, pagination, filters and ordering, with AnimatedList exit/reorder and CountTo. A shared render slot in RecordList would avoid duplicating that small configuration. The detail sidebar retains resolved issue history. No un-resolve operation exists, so there is no Undo.
- **Notes and sheets** use Collapse, Appear, the existing Sheet and Button states. Feedback uses the shared EN/SW copy for Done, Failed and Try Again. Existing server messages and settled labels are unchanged.

## Verification

Production-mode Next.js on port 3003 with only `http://127.0.0.1:54321`. The local setup script ran before launching builds and checks. The disposable staff seed reported both logins already existed. Chromium used the local Owner, touch emulation at 390×844 and desktop at 1440×900. No reset or production access.

## Frame strips

R0 capture sign-in and strip helper. Each JPG has 0, 60, 120, 200 and 400 ms targets plus settled. Chrome animation playback ran at 0.25×. Labels include actual elapsed time. Network and CountTo's JavaScript clock run at normal speed. Status and issue strips start at the observed update, failure at the failed button, note and amend at activation. The rejected request was simulated by aborting the local POST.

|Viewport|Motion|Status|Failure|Resolve|Note|Amend|
|---|---|---|---|---|---|---|
|1440×900|full|[Strip](1440-full-status.jpg)|[Strip](1440-full-failure.jpg)|[Strip](1440-full-issue.jpg)|[Strip](1440-full-note.jpg)|[Strip](1440-full-amend.jpg)|
|1440×900|less|[Strip](1440-less-status.jpg)|[Strip](1440-less-failure.jpg)|[Strip](1440-less-issue.jpg)|[Strip](1440-less-note.jpg)|[Strip](1440-less-amend.jpg)|
|390×844|full|[Strip](390-full-status.jpg)|[Strip](390-full-failure.jpg)|[Strip](390-full-issue.jpg)|[Strip](390-full-note.jpg)|[Strip](390-full-amend.jpg)|
|390×844|less|[Strip](390-less-status.jpg)|[Strip](390-less-failure.jpg)|[Strip](390-less-issue.jpg)|[Strip](390-less-note.jpg)|[Strip](390-less-amend.jpg)|

The first issue resolution was a real local write on desktop. Three preloaded browser contexts replayed that same server response without repeating the write. All four showed the old row inert, aria-hidden and exiting, then three rows instead of four. The count changed from 4 / 4 to 3 / 3. The first remaining order link received focus at the removed row's index. No toast stole focus.

Failure retained primary button focus and exposed Try Again in every configuration. The note form focused the textarea and returned to Add Note on cancel. Amend opened with the shared sheet's Close control focused, and adding a product focused the search field. A separate 390 px check at 4× CPU verified real note save, clearing the note, focus and toast, the Other cancellation field, digital payment reference and opening Delivery Failed. No cancellation, payment, amendment or delivery failure was submitted.


## Status Timing

The R0 `probe-status.mjs` sampler was adapted in scratch for port 3003, the demo order, the shared toast selector and a longer observation window. A DOM observer recorded changes between 100 ms samples. Times are milliseconds from activation. These are DOM times, not compositor timestamps.

|Width and motion|Response|Busy|Preparing|Done and toast|First sampled step / toast|
|---|---|---:|---:|---:|---:|
|390 full|Local action|67|336|345|439 / 439|
|390 less|Replay|59|96|107|108 / 108|
|1440 full|Replay|49|74|94|107 / 107|
|1440 less|Replay|31|61|76|102 / 102|

JU-900252 moved from Confirmed to Preparing. The phone sent the real request. Three preloaded contexts reused its response to avoid three additional writes. The refreshed step preceded success by 9–20 ms. The 100 ms sampler first saw both together in every run. On the real request the old step was still busy at 206 ms, the new step was busy at 336 ms, and the button returned to idle at 950 ms. The primary action retained focus. The largest observed status layout shift excluding recent input was 0.0045 on phone and zero on desktop. Issue exit measured zero compared with 0.053 in R0.

## Settled Parity

Compared production builds of local integrated baseline `89a44848` and implementation `e1b4cf1a`. Both used the same final demo data, account, routes, viewports and reduced-motion setting. Captured lossless viewport PNGs with animations disabled, repeated after 500 ms and compared every RGB pixel with zero tolerance. An earlier comparison across different order counts changed the header, so both builds were captured again with matching counts.

|Screen|1440×900 changed pixels, first / repeat run|390×844 changed pixels, first / repeat run|
|---|---:|---:|
|Orders|0 / 0|0 / 0|
|Order detail (JU-900255)|32 / 0|0 / 0|
|Order Issues|0 / 0|0 / 0|

All 500 ms pairs were identical. The first baseline run differed at 32 rounded-corner edge pixels within x372–421, y562–604. A fresh run of the unchanged baseline against the same implementation PNGs reproduced all six exactly. No masking or threshold applied. **6/6 identical on repeat, zero reproducible changed pixels.**

## R0 Re-Score

Author assessment of the exercised flows. R0 uses the mean of applicable columns. C1–C10 cover continuity, feedback, loading, lists and filters, overlays, navigation, timing, stability, reduced motion and accessibility, and polish.

|Screen|C1|C2|C3|C4|C5|C6|C7|C8|C9|C10|R0|Now|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Order detail|9|10|9|9|9|9|9|9|9|9|4.8|**9.1**|
|Order Issues|9|10|9|9|–|9|9|9|8|9|3.9|**9.0**|

Detail earns its strongest mark for server-confirmed feedback and uninterrupted pending state. Small phone movement and initial shared Sheet focus on Close leave room for improvement. Issues gains from the stable exit, count and confirmation. Focus reaches the adjacent order link, one tab stop before its Resolve action. Shared loading, routing and filters were judged within these paths. Filter combinations and pagination were not independently audited. Device coverage was browser emulation. Only the first status and resolution recordings exercised real write latency.

## Local Data and Cleanup

- JU-900248, 249, 250, 251 and 258 advanced from Confirmed to Preparing across development and verification.
- JU-900252 and 253 advanced from Awaiting Confirmation through Confirmed to Preparing. JU-900256 advanced from New through those same stages to Preparing.
- Resolved the demo issue ending in 0003 on JU-900235. The other open issues were left alone.
- Restored JU-900255's empty note and verified it was clear. The eight advances and one resolution remain because the supported actions provide no rollback. No history was rewritten.

## Checks

Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (899 keys), `npm test --silent` (1,043 tests in 106 files) and `npm run build`. Existing build warnings remain.
