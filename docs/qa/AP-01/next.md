# AP-02 measurement plan

Planning only; no upload, storage write, database mutation, optimization change or performance measurement was performed for AP-02.

## Source contract

At base dd96ea9, src/lib/admin/media.ts accepts JPEG, PNG and WebP up to 8 MiB, with edges from 600 to 4000 px and maximum aspect ratio 1.35. src/lib/admin/media-actions.ts uploads validated bytes unchanged. next.config.ts disables image optimization on the assumption that catalogue assets are already 800 px WebP. The source establishes a possible mismatch, not actual transfer cost.

## Local fixture matrix

Use copies of existing repository product photographs with readable labels. Record original path, SHA-256, format, dimensions, aspect ratio and bytes. Derive explicitly labelled local fixtures only: JPEG/PNG/WebP at 600, 800, 1600 and 4000 px; square and allowed portrait/landscape ratios; transparent WebP/PNG where supported. Include an accepted near-8-MiB sample and rejected over-limit controls. Upscaling is a boundary fixture, never evidence of real image detail. Validate bytes through the existing pure inspectImage function; never invoke the server upload action.

## Repeatable delivery measurements

Inspect each thumbnail/card/detail consumer and reserve its paths with Lead before implementation. Build an isolated local fixture using the real image props and global unoptimized setting, with local URLs in place of Supabase assets. Block all external traffic. Use port 3004 if serving it.

Measure at 390 and 1440 CSS px, DPR 1 and 2, with one pinned browser version. Record currentSrc, src/srcset/sizes, natural dimensions, rendered CSS dimensions, resource encoded/decoded/transfer bytes, request count and cache status. Separate cold from warm cache. Run five repetitions per case; record median and range. For a throttled lab comparison pin bandwidth, latency and CPU settings; do not present these as real-user Core Web Vitals. Keep server headers and compression identical across variants.

Compare the existing 800 px WebP baseline with accepted untransformed larger JPEG/PNG/WebP fixtures at identical product placements. Record screenshot crops for labels, edges, transparency and aspect ratio. An apparent byte saving fails if it crops the product or makes labels materially harder to read at the intended size.

## Decision and acceptance

Publish raw fixture inventory and measurements before proposing a pipeline change. Identify whether thumbnail/card/detail requests download originals and whether any consumer selects a smaller asset. Propose the smallest change supported by measurements: upload derivatives, bounded delivery variants or another explicitly reviewed option. Do not assume the Next optimizer is automatically best or introduce spending.

The next implementation proposal must preserve originals, aspect ratio, alpha where present, stable SKU/media ownership, server authorization, audit semantics and legibility. Agree byte/dimension budgets from measured baselines with Lead; no invented business threshold. Report limitations separately: local fixture data is not a live Supabase/CDN or customer-device result.
