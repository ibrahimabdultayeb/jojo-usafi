# AP-02 handoff

**No new dependencies.** Existing lockfile-pinned Sharp is used by local generators, validation tests and measurement inspection; Next uses its existing optimizer. No package or lockfile changed.

## Outcome and integration

Status: needs-review. Base: 9023899. Branch: granular/jojo-accessibility-performance-8d8c55.
Checkpoint 2ac1085 adds fixtures and fixes the measured VP8 header defect; c980776 records the before matrix. Final result is the commit containing this report. Lead integrates; no merge/rebase/push/reset or deployment performed.

The single delivery mismatch was confirmed in 162 isolated browser cases: unoptimized images ignored the existing ProductPhoto sizes hints and delivered originals. For example, a 4000x3000, 276,753-byte JPEG reached an 80x80 CSS-pixel thumbnail.

The bounded fix changes only the images block of next.config.ts: enable Next's existing responsive optimizer and allow only the configured origin's /storage/v1/object/public/** URLs. Existing local images remain supported. No original image, upload action, stored media row, checksum, SKU, authorization or audit path is changed. Existing media URLs stay valid. No component edits are needed; see frontend-handoff.md.

The real fixtures also exposed an existing lossy WebP VP8 parser error: width/height were read one byte late and as big endian. An 800x800 WebP was reported as 800x830, and a valid 1000x1300 WebP was rejected. media.ts now reads little-endian values at bytes 26/28. The old synthetic test builder encoded the same incorrect offsets, so it was corrected and independently encoded fixtures now check the dimensions against Sharp. No historical records were rewritten.

## Measured effect

Chromium 153.0.8010.12 on Windows, actual CSS viewports 390/1440/3440 and DPR 1/2; thumbnail/card/detail, JPEG/PNG/WebP, nine synthetic assets. 162 before + 162 after cases, with five cold-browser-cache transfers of each browser-selected URL and a warm-cache observation. Full table and methodology: measurements.md; exact sizes/srcset/currentSrc: before.json and after.json.

For the landscape JPEG at 1440 CSS px, DPR 2:

| Context | Before body bytes / pixels | After body bytes / pixels | Reduction |
| --- | --- | --- | --- |
| Thumbnail | 276753 / 4000x3000 | 1868 / 256x192 | 99.3% |
| Card | 276753 / 4000x3000 | 6890 / 640x480 | 97.5% |
| Detail | 276753 / 4000x3000 | 16566 / 1200x900 | 94.0% |

All 162 paired fixture payloads became smaller. Aspect ratios and rendered geometry are unchanged; alpha controls pass. Retained default widths give the 80px thumbnail a minimum 96px candidate at DPR 1, while 560px desktop detail selects 640px / 1200px candidates for DPR 1/2. This meets the detail's 1120 device-pixel requirement at DPR 2 rather than permanently reducing uploads to thumbnail resolution. Existing 600px minimum short edge is unchanged; small originals are not enlarged. The default quality 75 was used.

The two desktop detail crops were visually inspected. The label headings and small synthetic copy remain readable; no cropping or aspect change was observed. Thumbnail label text is not claimed readable. These flat synthetic labels compress differently from photographs. No live transfer cost, speed improvement, Core Web Vitals or real-user result is asserted.

## Changed paths

- next.config.ts: images block only.
- src/lib/admin/media.ts and media.test.ts: correct VP8 dimensions and synthetic builder.
- src/lib/admin/media.fixtures.test.ts: 11 real-encoding/boundary checks without server actions.
- src/lib/images/config.test.ts: 3 config/allow-list/responsive-candidate tests using a fake host.
- docs/qa/AP-02/: generation, isolated Next harness, measurement/summary scripts, nine small synthetic fixtures and manifest, before/after JSON, two PNGs, measurements.md, frontend-handoff.md and this report.

No new ignored files were forced into Git. Runtime logs stay ignored. No traces were recorded; largest fixture is 276753 bytes, screenshots are 24416 and 41448 bytes, JSON files are 104652 and 256168 bytes. AP-01's previously tracked evidence/logs were left to Lead as instructed.

## Checks actually run

- git log --oneline -1; git status --short; git remote -v: confirmed current AP-01 result 9023899, assigned branch, clean initial tree.
- node docs/qa/AP-02/generate.mjs: PASS, nine synthetic JPEG/PNG/WebP files (800x800, 1500x2000, 4000x3000). No real photos fetched/copied.
- node docs/qa/AP-02/validate.mjs: isolated inspection exposed the pre-fix WebP dimension error.
- npx vitest run src/lib/admin/media.fixtures.test.ts: before fix, 9 passed / 2 failed as expected for the reproduced dimension defect.
- npx vitest run src/lib/admin/media.test.ts src/lib/admin/media.fixtures.test.ts: after fix, 29 passed.
- node node_modules/next/dist/bin/next dev docs/qa/AP-02/harness -p 3004: isolated local harness (equivalent npx command in measurements.md), no production app/data imports. Root image config and real ProductPhoto are reused.
- node docs/qa/AP-02/measure.mjs before: final complete run PASS, 162 cases.
- node docs/qa/AP-02/measure.mjs after: PASS, 162 cases.
- node docs/qa/AP-02/summarize.mjs: PASS, 162 paired payload/dimension checks and transparency controls, also rerun after moving the harness build cache.
- npx vitest run src/lib/images/config.test.ts: PASS, 3 tests.
- npm run typecheck: PASS, including final harness configuration.
- npm run lint: PASS. Initial failure was generated code under nested harness/.next; harness distDir now uses its own ignored node_modules/.cache/ap02-next. Only this task's old generated cache was removed, with its resolved path checked. No project lint rule changed.
- npm test: PASS, 24 test files / 274 tests.
- git diff --check: PASS.

Early harness startup/measurement attempts failed or were interrupted while fixing local setup (module resolution, BOM, external TSX compilation and runner capture duration); they are not counted as completed matrices. Final before.json/after.json are written only when all 162 cases succeed. The runner uses repeated fetches of a selected image URL for byte stability, not five separate page render measurements.

No root production build, shared-data scripts, admin upload, database calls, Storage writes, authenticated end-to-end suite or deployment was run. Local server remains available at http://localhost:3004 for the visible fixture; no other server was stopped.

## Evidence level and remaining limits

Evidence level: isolated fixture plus source/unit checks. No screen reader, physical device, Firefox/WebKit, live Supabase/CDN or deployed Vercel optimizer test. Browser cache was disabled for cold samples; origin and optimizer caches were not purged. Transfer sizes are Resource Timing estimates including its standard header allowance, not packet-capture bytes.

The images flag affects other Next Image consumers too. Lead/Frontend should smoke-check the integrated storefront, admin images and local showroom assets. The remote boundary is unit-tested with a fake host; real deployed remote access, optimizer caching and hosting quota/cost need verification before rollout. No new spend or service was enabled. No blocking component edit is requested.

This corrects newly inspected WebP dimensions; it does not repair any historically incorrect stored metadata. A separate authorized read-only audit could establish whether affected records exist.

## References and next useful task

Next: Lead reviews the config and integrates sequentially; then verifies deployed image delivery and optimizer quota with representative approved photos before release. Frontend verifies real container widths against existing sizes hints.

- [Next 15 Image API: unoptimized, sizes and remotePatterns](https://nextjs.org/docs/15/app/api-reference/components/image)
- [Supabase public-storage URL contract](https://supabase.com/docs/guides/storage/serving/downloads)
- [WebP container specification and VP8 frame-header reference](https://developers.google.com/speed/webp/docs/riff_container)

Supabase guidance was consulted for the public URL boundary only. User-authorized isolated testing takes precedence over any generic live test-query recommendation.
