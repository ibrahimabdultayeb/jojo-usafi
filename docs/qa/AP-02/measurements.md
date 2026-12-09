# AP-02 local delivery measurements

No new dependencies. Synthetic test assets only; no live storage fetches, uploads or database calls.

## Method

Commands: `node docs/qa/AP-02/generate.mjs`, `node docs/qa/AP-02/measure.mjs before`, `node docs/qa/AP-02/measure.mjs after`, `node docs/qa/AP-02/summarize.mjs`.
Run the isolated Next harness with `npx next dev docs/qa/AP-02/harness -p 3004`. Baseline delivery config is in commit c980776; after uses the root images configuration.
Browser: Chromium 153.0.8010.12, Windows; actual widths 390/1440/3440 CSS px and DPR 1/2 asserted. Each phase covers 9 assets x 3 contexts x 3 widths x 2 DPR = 162 cases. Real ProductPhoto is imported unchanged; controlled wrapper CSS supplies thumbnail 80px, mobile card 171px, desktop card 250px, mobile detail 358px and desktop detail 560px. This is an isolated delivery measurement, not a whole-page layout audit.

Each case first loads the real image and records browser currentSrc, sizes, srcset, density-corrected natural dimensions and CSS box. The selected response is decoded with Sharp to obtain its actual encoded dimensions. Five subsequent cold browser fetches use that exact URL and the original image Accept header with browser cache disabled. The table shows median Resource Timing transferSize and min/max; body bytes are verified from all five responses. This measures bytes, not speed. Cache is then enabled and two same-URL fetches record the warm transfer. Origin/optimizer caches were not purged: this is cold browser cache, not a cold CDN benchmark. Resource Timing includes the browser's 300-byte header estimate, not packet-capture wire bytes.

No network/CPU throttling or latency/Core Web Vitals claims. All browser requests assert localhost. Local original image response cache headers remain identical across phases; optimized response headers are Next's defaults, an intentional delivery difference. Blank srcset/sizes before means the unoptimized setting omitted responsive hints. Exact full srcset, sizes, natural dimensions and URLs are in before.json and after.json.

## Bounded correction and width choice

The images block now enables Next responsive optimization and allows remote fetching only from the configured public-storage origin/path. No upload bytes, records or URLs are rewritten. Existing minimum accepted short edge remains 600px. Keep Next's default candidate widths: the existing 80px thumbnail hint selects at least 96px at DPR 1 and 256px at DPR 2. Desktop 560px detail selects 640px / 1200px candidates, covering the 560 / 1120 device-pixel requirement. Existing 800px originals are not enlarged by the optimizer. This preserves label inspection in detail views instead of permanently shrinking every upload to a thumbnail. Quality remains Next's default 75, measured here; it is not a newly invented upload requirement.

Desktop detail before/after screenshots were visually inspected: no crop or aspect change; synthetic headings and label copy remain readable at the tested size. Tiny thumbnail text is not claimed to be readable. Original synthetic landscape JPEG has black side margins (from its transparent SVG letterbox); those margins are preserved, not introduced by the fix. PNG/WebP alpha preservation and all 162 delivered aspect ratios are asserted by summarize.mjs.

## Selected impact: 4000 x 3000 JPEG, desktop DPR 2

| Context | Before body bytes | After body bytes | Reduction | After encoded pixels |
|---|---:|---:|---:|---|
| thumb | 276753 | 1868 | 99.3% | 256 x 192 |
| card | 276753 | 6890 | 97.5% | 640 x 480 |
| detail | 276753 | 16566 | 94.0% | 1200 x 900 |

## Full measurement table

Each row includes the actual selected URL. Full candidate strings are retained in JSON to keep this table readable. Rendered values are image element boxes; object-contain/padding reduces the painted product area.

### before

| Asset / context | Viewport / DPR | Original px | Delivered px | Natural CSS px | Rendered CSS px | Body B | Transfer B median [range] | Warm B | Requested URL |
|---|---|---|---|---|---|---:|---|---:|---|
| square-800.jpeg / thumb | 390 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / card | 390 / 1 | 800x800 | 800x800 | 800x800 | 171x171 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / detail | 390 / 1 | 800x800 | 800x800 | 800x800 | 358x358 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.png / thumb | 390 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / card | 390 / 1 | 800x800 | 800x800 | 800x800 | 171x171 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / detail | 390 / 1 | 800x800 | 800x800 | 800x800 | 358x358 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.webp / thumb | 390 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / card | 390 / 1 | 800x800 | 800x800 | 800x800 | 171x171 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / detail | 390 / 1 | 800x800 | 800x800 | 800x800 | 358x358 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| portrait-1500.jpeg / thumb | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / card | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 171x171 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / detail | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 358x358 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.png / thumb | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / card | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 171x171 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / detail | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 358x358 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.webp / thumb | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / card | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 171x171 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / detail | 390 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 358x358 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| landscape-4000.jpeg / thumb | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / card | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 171x171 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / detail | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 358x358 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.png / thumb | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / card | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 171x171 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / detail | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 358x358 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.webp / thumb | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / card | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 171x171 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / detail | 390 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 358x358 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| square-800.jpeg / thumb | 390 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / card | 390 / 2 | 800x800 | 800x800 | 800x800 | 171x171 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / detail | 390 / 2 | 800x800 | 800x800 | 800x800 | 358x358 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.png / thumb | 390 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / card | 390 / 2 | 800x800 | 800x800 | 800x800 | 171x171 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / detail | 390 / 2 | 800x800 | 800x800 | 800x800 | 358x358 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.webp / thumb | 390 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / card | 390 / 2 | 800x800 | 800x800 | 800x800 | 171x171 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / detail | 390 / 2 | 800x800 | 800x800 | 800x800 | 358x358 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| portrait-1500.jpeg / thumb | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / card | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 171x171 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / detail | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 358x358 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.png / thumb | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / card | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 171x171 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / detail | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 358x358 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.webp / thumb | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / card | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 171x171 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / detail | 390 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 358x358 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| landscape-4000.jpeg / thumb | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / card | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 171x171 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / detail | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 358x358 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.png / thumb | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / card | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 171x171 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / detail | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 358x358 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.webp / thumb | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / card | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 171x171 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / detail | 390 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 358x358 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| square-800.jpeg / thumb | 1440 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / card | 1440 / 1 | 800x800 | 800x800 | 800x800 | 250x250 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / detail | 1440 / 1 | 800x800 | 800x800 | 800x800 | 560x560 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.png / thumb | 1440 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / card | 1440 / 1 | 800x800 | 800x800 | 800x800 | 250x250 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / detail | 1440 / 1 | 800x800 | 800x800 | 800x800 | 560x560 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.webp / thumb | 1440 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / card | 1440 / 1 | 800x800 | 800x800 | 800x800 | 250x250 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / detail | 1440 / 1 | 800x800 | 800x800 | 800x800 | 560x560 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| portrait-1500.jpeg / thumb | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / card | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / detail | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.png / thumb | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / card | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / detail | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.webp / thumb | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / card | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / detail | 1440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| landscape-4000.jpeg / thumb | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / card | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / detail | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.png / thumb | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / card | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / detail | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.webp / thumb | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / card | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / detail | 1440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| square-800.jpeg / thumb | 1440 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / card | 1440 / 2 | 800x800 | 800x800 | 800x800 | 250x250 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / detail | 1440 / 2 | 800x800 | 800x800 | 800x800 | 560x560 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.png / thumb | 1440 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / card | 1440 / 2 | 800x800 | 800x800 | 800x800 | 250x250 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / detail | 1440 / 2 | 800x800 | 800x800 | 800x800 | 560x560 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.webp / thumb | 1440 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / card | 1440 / 2 | 800x800 | 800x800 | 800x800 | 250x250 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / detail | 1440 / 2 | 800x800 | 800x800 | 800x800 | 560x560 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| portrait-1500.jpeg / thumb | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / card | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / detail | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.png / thumb | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / card | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / detail | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.webp / thumb | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / card | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / detail | 1440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| landscape-4000.jpeg / thumb | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / card | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / detail | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.png / thumb | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / card | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / detail | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.webp / thumb | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / card | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / detail | 1440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| square-800.jpeg / thumb | 3440 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / card | 3440 / 1 | 800x800 | 800x800 | 800x800 | 250x250 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / detail | 3440 / 1 | 800x800 | 800x800 | 800x800 | 560x560 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.png / thumb | 3440 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / card | 3440 / 1 | 800x800 | 800x800 | 800x800 | 250x250 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / detail | 3440 / 1 | 800x800 | 800x800 | 800x800 | 560x560 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.webp / thumb | 3440 / 1 | 800x800 | 800x800 | 800x800 | 80x80 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / card | 3440 / 1 | 800x800 | 800x800 | 800x800 | 250x250 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / detail | 3440 / 1 | 800x800 | 800x800 | 800x800 | 560x560 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| portrait-1500.jpeg / thumb | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / card | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / detail | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.png / thumb | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / card | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / detail | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.webp / thumb | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / card | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / detail | 3440 / 1 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| landscape-4000.jpeg / thumb | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / card | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / detail | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.png / thumb | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / card | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / detail | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.webp / thumb | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / card | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / detail | 3440 / 1 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| square-800.jpeg / thumb | 3440 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / card | 3440 / 2 | 800x800 | 800x800 | 800x800 | 250x250 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.jpeg / detail | 3440 / 2 | 800x800 | 800x800 | 800x800 | 560x560 | 38409 | 38709 [38709,38709] | 0 | http://localhost:3004/api/image?file=square-800.jpeg |
| square-800.png / thumb | 3440 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / card | 3440 / 2 | 800x800 | 800x800 | 800x800 | 250x250 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.png / detail | 3440 / 2 | 800x800 | 800x800 | 800x800 | 560x560 | 31804 | 32104 [32104,32104] | 0 | http://localhost:3004/api/image?file=square-800.png |
| square-800.webp / thumb | 3440 / 2 | 800x800 | 800x800 | 800x800 | 80x80 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / card | 3440 / 2 | 800x800 | 800x800 | 800x800 | 250x250 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| square-800.webp / detail | 3440 / 2 | 800x800 | 800x800 | 800x800 | 560x560 | 19476 | 19776 [19776,19776] | 0 | http://localhost:3004/api/image?file=square-800.webp |
| portrait-1500.jpeg / thumb | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / card | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.jpeg / detail | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 107706 | 108006 [108006,108006] | 0 | http://localhost:3004/api/image?file=portrait-1500.jpeg |
| portrait-1500.png / thumb | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / card | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.png / detail | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 77898 | 78198 [78198,78198] | 0 | http://localhost:3004/api/image?file=portrait-1500.png |
| portrait-1500.webp / thumb | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 80x80 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / card | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 250x250 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| portrait-1500.webp / detail | 3440 / 2 | 1500x2000 | 1500x2000 | 1500x2000 | 560x560 | 44290 | 44590 [44590,44590] | 0 | http://localhost:3004/api/image?file=portrait-1500.webp |
| landscape-4000.jpeg / thumb | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / card | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.jpeg / detail | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 276753 | 277053 [277053,277053] | 0 | http://localhost:3004/api/image?file=landscape-4000.jpeg |
| landscape-4000.png / thumb | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / card | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.png / detail | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 204089 | 204389 [204389,204389] | 0 | http://localhost:3004/api/image?file=landscape-4000.png |
| landscape-4000.webp / thumb | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 80x80 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / card | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 250x250 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |
| landscape-4000.webp / detail | 3440 / 2 | 4000x3000 | 4000x3000 | 4000x3000 | 560x560 | 107260 | 107560 [107560,107560] | 0 | http://localhost:3004/api/image?file=landscape-4000.webp |

### after

| Asset / context | Viewport / DPR | Original px | Delivered px | Natural CSS px | Rendered CSS px | Body B | Transfer B median [range] | Warm B | Requested URL |
|---|---|---|---|---|---|---:|---|---:|---|
| square-800.jpeg / thumb | 390 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 734 | 1034 [1034,1034] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=96&q=75 |
| square-800.jpeg / card | 390 / 1 | 800x800 | 256x256 | 195x195 | 171x171 | 2624 | 2924 [2924,2924] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=256&q=75 |
| square-800.jpeg / detail | 390 / 1 | 800x800 | 640x640 | 390x390 | 358x358 | 9482 | 9782 [9782,9782] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=640&q=75 |
| square-800.png / thumb | 390 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 752 | 1052 [1052,1052] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=96&q=75 |
| square-800.png / card | 390 / 1 | 800x800 | 256x256 | 195x195 | 171x171 | 2664 | 2964 [2964,2964] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=256&q=75 |
| square-800.png / detail | 390 / 1 | 800x800 | 640x640 | 390x390 | 358x358 | 9540 | 9840 [9840,9840] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=640&q=75 |
| square-800.webp / thumb | 390 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 754 | 1054 [1054,1054] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=96&q=75 |
| square-800.webp / card | 390 / 1 | 800x800 | 256x256 | 195x195 | 171x171 | 2610 | 2910 [2910,2910] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=256&q=75 |
| square-800.webp / detail | 390 / 1 | 800x800 | 640x640 | 390x390 | 358x358 | 8702 | 9002 [9002,9002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=640&q=75 |
| portrait-1500.jpeg / thumb | 390 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 848 | 1148 [1148,1148] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=96&q=75 |
| portrait-1500.jpeg / card | 390 / 1 | 1500x2000 | 256x341 | 195x259 | 171x171 | 2766 | 3066 [3066,3066] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=256&q=75 |
| portrait-1500.jpeg / detail | 390 / 1 | 1500x2000 | 640x853 | 390x519 | 358x358 | 10036 | 10336 [10336,10336] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=640&q=75 |
| portrait-1500.png / thumb | 390 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 932 | 1232 [1232,1232] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=96&q=75 |
| portrait-1500.png / card | 390 / 1 | 1500x2000 | 256x341 | 195x259 | 171x171 | 2976 | 3276 [3276,3276] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=256&q=75 |
| portrait-1500.png / detail | 390 / 1 | 1500x2000 | 640x853 | 390x519 | 358x358 | 10416 | 10716 [10716,10716] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=640&q=75 |
| portrait-1500.webp / thumb | 390 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 856 | 1156 [1156,1156] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=96&q=75 |
| portrait-1500.webp / card | 390 / 1 | 1500x2000 | 256x341 | 195x259 | 171x171 | 2934 | 3234 [3234,3234] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=256&q=75 |
| portrait-1500.webp / detail | 390 / 1 | 1500x2000 | 640x853 | 390x519 | 358x358 | 10004 | 10304 [10304,10304] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=640&q=75 |
| landscape-4000.jpeg / thumb | 390 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 654 | 954 [954,954] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=96&q=75 |
| landscape-4000.jpeg / card | 390 / 1 | 4000x3000 | 256x192 | 195x146 | 171x171 | 1868 | 2168 [2168,2168] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=256&q=75 |
| landscape-4000.jpeg / detail | 390 / 1 | 4000x3000 | 640x480 | 390x292 | 358x358 | 6890 | 7190 [7190,7190] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=640&q=75 |
| landscape-4000.png / thumb | 390 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 708 | 1008 [1008,1008] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=96&q=75 |
| landscape-4000.png / card | 390 / 1 | 4000x3000 | 256x192 | 195x146 | 171x171 | 1956 | 2256 [2256,2256] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=256&q=75 |
| landscape-4000.png / detail | 390 / 1 | 4000x3000 | 640x480 | 390x292 | 358x358 | 6994 | 7294 [7294,7294] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=640&q=75 |
| landscape-4000.webp / thumb | 390 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 666 | 966 [966,966] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=96&q=75 |
| landscape-4000.webp / card | 390 / 1 | 4000x3000 | 256x192 | 195x146 | 171x171 | 1870 | 2170 [2170,2170] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=256&q=75 |
| landscape-4000.webp / detail | 390 / 1 | 4000x3000 | 640x480 | 390x292 | 358x358 | 6702 | 7002 [7002,7002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=640&q=75 |
| square-800.jpeg / thumb | 390 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2624 | 2924 [2924,2924] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=256&q=75 |
| square-800.jpeg / card | 390 / 2 | 800x800 | 640x640 | 195x195 | 171x171 | 9482 | 9782 [9782,9782] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=640&q=75 |
| square-800.jpeg / detail | 390 / 2 | 800x800 | 800x800 | 376x376 | 358x358 | 13090 | 13390 [13390,13390] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=828&q=75 |
| square-800.png / thumb | 390 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2664 | 2964 [2964,2964] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=256&q=75 |
| square-800.png / card | 390 / 2 | 800x800 | 640x640 | 195x195 | 171x171 | 9540 | 9840 [9840,9840] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=640&q=75 |
| square-800.png / detail | 390 / 2 | 800x800 | 800x800 | 376x376 | 358x358 | 12962 | 13262 [13262,13262] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=828&q=75 |
| square-800.webp / thumb | 390 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2610 | 2910 [2910,2910] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=256&q=75 |
| square-800.webp / card | 390 / 2 | 800x800 | 640x640 | 195x195 | 171x171 | 8702 | 9002 [9002,9002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=640&q=75 |
| square-800.webp / detail | 390 / 2 | 800x800 | 800x800 | 376x376 | 358x358 | 12748 | 13048 [13048,13048] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=828&q=75 |
| portrait-1500.jpeg / thumb | 390 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2766 | 3066 [3066,3066] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=256&q=75 |
| portrait-1500.jpeg / card | 390 / 2 | 1500x2000 | 640x853 | 195x259 | 171x171 | 10036 | 10336 [10336,10336] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=640&q=75 |
| portrait-1500.jpeg / detail | 390 / 2 | 1500x2000 | 828x1104 | 390x520 | 358x358 | 14574 | 14874 [14874,14874] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=828&q=75 |
| portrait-1500.png / thumb | 390 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2976 | 3276 [3276,3276] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=256&q=75 |
| portrait-1500.png / card | 390 / 2 | 1500x2000 | 640x853 | 195x259 | 171x171 | 10416 | 10716 [10716,10716] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=640&q=75 |
| portrait-1500.png / detail | 390 / 2 | 1500x2000 | 828x1104 | 390x520 | 358x358 | 14858 | 15158 [15158,15158] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=828&q=75 |
| portrait-1500.webp / thumb | 390 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2934 | 3234 [3234,3234] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=256&q=75 |
| portrait-1500.webp / card | 390 / 2 | 1500x2000 | 640x853 | 195x259 | 171x171 | 10004 | 10304 [10304,10304] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=640&q=75 |
| portrait-1500.webp / detail | 390 / 2 | 1500x2000 | 828x1104 | 390x520 | 358x358 | 13918 | 14218 [14218,14218] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=828&q=75 |
| landscape-4000.jpeg / thumb | 390 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1868 | 2168 [2168,2168] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=256&q=75 |
| landscape-4000.jpeg / card | 390 / 2 | 4000x3000 | 640x480 | 195x146 | 171x171 | 6890 | 7190 [7190,7190] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=640&q=75 |
| landscape-4000.jpeg / detail | 390 / 2 | 4000x3000 | 828x621 | 390x292 | 358x358 | 10022 | 10322 [10322,10322] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=828&q=75 |
| landscape-4000.png / thumb | 390 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1956 | 2256 [2256,2256] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=256&q=75 |
| landscape-4000.png / card | 390 / 2 | 4000x3000 | 640x480 | 195x146 | 171x171 | 6994 | 7294 [7294,7294] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=640&q=75 |
| landscape-4000.png / detail | 390 / 2 | 4000x3000 | 828x621 | 390x292 | 358x358 | 10056 | 10356 [10356,10356] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=828&q=75 |
| landscape-4000.webp / thumb | 390 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1870 | 2170 [2170,2170] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=256&q=75 |
| landscape-4000.webp / card | 390 / 2 | 4000x3000 | 640x480 | 195x146 | 171x171 | 6702 | 7002 [7002,7002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=640&q=75 |
| landscape-4000.webp / detail | 390 / 2 | 4000x3000 | 828x621 | 390x292 | 358x358 | 9936 | 10236 [10236,10236] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=828&q=75 |
| square-800.jpeg / thumb | 1440 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 734 | 1034 [1034,1034] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=96&q=75 |
| square-800.jpeg / card | 1440 / 1 | 800x800 | 256x256 | 249x249 | 250x250 | 2624 | 2924 [2924,2924] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=256&q=75 |
| square-800.jpeg / detail | 1440 / 1 | 800x800 | 640x640 | 559x559 | 560x560 | 9482 | 9782 [9782,9782] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=640&q=75 |
| square-800.png / thumb | 1440 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 752 | 1052 [1052,1052] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=96&q=75 |
| square-800.png / card | 1440 / 1 | 800x800 | 256x256 | 249x249 | 250x250 | 2664 | 2964 [2964,2964] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=256&q=75 |
| square-800.png / detail | 1440 / 1 | 800x800 | 640x640 | 559x559 | 560x560 | 9540 | 9840 [9840,9840] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=640&q=75 |
| square-800.webp / thumb | 1440 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 754 | 1054 [1054,1054] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=96&q=75 |
| square-800.webp / card | 1440 / 1 | 800x800 | 256x256 | 249x249 | 250x250 | 2610 | 2910 [2910,2910] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=256&q=75 |
| square-800.webp / detail | 1440 / 1 | 800x800 | 640x640 | 559x559 | 560x560 | 8702 | 9002 [9002,9002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=640&q=75 |
| portrait-1500.jpeg / thumb | 1440 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 848 | 1148 [1148,1148] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=96&q=75 |
| portrait-1500.jpeg / card | 1440 / 1 | 1500x2000 | 256x341 | 249x333 | 250x250 | 2766 | 3066 [3066,3066] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=256&q=75 |
| portrait-1500.jpeg / detail | 1440 / 1 | 1500x2000 | 640x853 | 559x746 | 560x560 | 10036 | 10336 [10336,10336] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=640&q=75 |
| portrait-1500.png / thumb | 1440 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 932 | 1232 [1232,1232] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=96&q=75 |
| portrait-1500.png / card | 1440 / 1 | 1500x2000 | 256x341 | 249x333 | 250x250 | 2976 | 3276 [3276,3276] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=256&q=75 |
| portrait-1500.png / detail | 1440 / 1 | 1500x2000 | 640x853 | 559x746 | 560x560 | 10416 | 10716 [10716,10716] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=640&q=75 |
| portrait-1500.webp / thumb | 1440 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 856 | 1156 [1156,1156] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=96&q=75 |
| portrait-1500.webp / card | 1440 / 1 | 1500x2000 | 256x341 | 249x333 | 250x250 | 2934 | 3234 [3234,3234] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=256&q=75 |
| portrait-1500.webp / detail | 1440 / 1 | 1500x2000 | 640x853 | 559x746 | 560x560 | 10004 | 10304 [10304,10304] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=640&q=75 |
| landscape-4000.jpeg / thumb | 1440 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 654 | 954 [954,954] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=96&q=75 |
| landscape-4000.jpeg / card | 1440 / 1 | 4000x3000 | 256x192 | 249x187 | 250x250 | 1868 | 2168 [2168,2168] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=256&q=75 |
| landscape-4000.jpeg / detail | 1440 / 1 | 4000x3000 | 640x480 | 559x419 | 560x560 | 6890 | 7190 [7190,7190] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=640&q=75 |
| landscape-4000.png / thumb | 1440 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 708 | 1008 [1008,1008] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=96&q=75 |
| landscape-4000.png / card | 1440 / 1 | 4000x3000 | 256x192 | 249x187 | 250x250 | 1956 | 2256 [2256,2256] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=256&q=75 |
| landscape-4000.png / detail | 1440 / 1 | 4000x3000 | 640x480 | 559x419 | 560x560 | 6994 | 7294 [7294,7294] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=640&q=75 |
| landscape-4000.webp / thumb | 1440 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 666 | 966 [966,966] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=96&q=75 |
| landscape-4000.webp / card | 1440 / 1 | 4000x3000 | 256x192 | 249x187 | 250x250 | 1870 | 2170 [2170,2170] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=256&q=75 |
| landscape-4000.webp / detail | 1440 / 1 | 4000x3000 | 640x480 | 559x419 | 560x560 | 6702 | 7002 [7002,7002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=640&q=75 |
| square-800.jpeg / thumb | 1440 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2624 | 2924 [2924,2924] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=256&q=75 |
| square-800.jpeg / card | 1440 / 2 | 800x800 | 640x640 | 250x250 | 250x250 | 9482 | 9782 [9782,9782] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=640&q=75 |
| square-800.jpeg / detail | 1440 / 2 | 800x800 | 800x800 | 373x373 | 560x560 | 13090 | 13390 [13390,13390] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=1200&q=75 |
| square-800.png / thumb | 1440 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2664 | 2964 [2964,2964] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=256&q=75 |
| square-800.png / card | 1440 / 2 | 800x800 | 640x640 | 250x250 | 250x250 | 9540 | 9840 [9840,9840] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=640&q=75 |
| square-800.png / detail | 1440 / 2 | 800x800 | 800x800 | 373x373 | 560x560 | 12962 | 13262 [13262,13262] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=1200&q=75 |
| square-800.webp / thumb | 1440 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2610 | 2910 [2910,2910] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=256&q=75 |
| square-800.webp / card | 1440 / 2 | 800x800 | 640x640 | 250x250 | 250x250 | 8702 | 9002 [9002,9002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=640&q=75 |
| square-800.webp / detail | 1440 / 2 | 800x800 | 800x800 | 373x373 | 560x560 | 12748 | 13048 [13048,13048] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=1200&q=75 |
| portrait-1500.jpeg / thumb | 1440 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2766 | 3066 [3066,3066] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=256&q=75 |
| portrait-1500.jpeg / card | 1440 / 2 | 1500x2000 | 640x853 | 250x333 | 250x250 | 10036 | 10336 [10336,10336] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=640&q=75 |
| portrait-1500.jpeg / detail | 1440 / 2 | 1500x2000 | 1200x1600 | 560x746 | 560x560 | 22470 | 22770 [22770,22770] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=1200&q=75 |
| portrait-1500.png / thumb | 1440 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2976 | 3276 [3276,3276] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=256&q=75 |
| portrait-1500.png / card | 1440 / 2 | 1500x2000 | 640x853 | 250x333 | 250x250 | 10416 | 10716 [10716,10716] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=640&q=75 |
| portrait-1500.png / detail | 1440 / 2 | 1500x2000 | 1200x1600 | 560x746 | 560x560 | 23070 | 23370 [23370,23370] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=1200&q=75 |
| portrait-1500.webp / thumb | 1440 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2934 | 3234 [3234,3234] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=256&q=75 |
| portrait-1500.webp / card | 1440 / 2 | 1500x2000 | 640x853 | 250x333 | 250x250 | 10004 | 10304 [10304,10304] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=640&q=75 |
| portrait-1500.webp / detail | 1440 / 2 | 1500x2000 | 1200x1600 | 560x746 | 560x560 | 21358 | 21658 [21658,21658] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=1200&q=75 |
| landscape-4000.jpeg / thumb | 1440 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1868 | 2168 [2168,2168] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=256&q=75 |
| landscape-4000.jpeg / card | 1440 / 2 | 4000x3000 | 640x480 | 250x187 | 250x250 | 6890 | 7190 [7190,7190] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=640&q=75 |
| landscape-4000.jpeg / detail | 1440 / 2 | 4000x3000 | 1200x900 | 560x420 | 560x560 | 16566 | 16866 [16866,16866] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=1200&q=75 |
| landscape-4000.png / thumb | 1440 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1956 | 2256 [2256,2256] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=256&q=75 |
| landscape-4000.png / card | 1440 / 2 | 4000x3000 | 640x480 | 250x187 | 250x250 | 6994 | 7294 [7294,7294] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=640&q=75 |
| landscape-4000.png / detail | 1440 / 2 | 4000x3000 | 1200x900 | 560x420 | 560x560 | 17342 | 17642 [17642,17642] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=1200&q=75 |
| landscape-4000.webp / thumb | 1440 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1870 | 2170 [2170,2170] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=256&q=75 |
| landscape-4000.webp / card | 1440 / 2 | 4000x3000 | 640x480 | 250x187 | 250x250 | 6702 | 7002 [7002,7002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=640&q=75 |
| landscape-4000.webp / detail | 1440 / 2 | 4000x3000 | 1200x900 | 560x420 | 560x560 | 16310 | 16610 [16610,16610] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=1200&q=75 |
| square-800.jpeg / thumb | 3440 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 734 | 1034 [1034,1034] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=96&q=75 |
| square-800.jpeg / card | 3440 / 1 | 800x800 | 256x256 | 249x249 | 250x250 | 2624 | 2924 [2924,2924] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=256&q=75 |
| square-800.jpeg / detail | 3440 / 1 | 800x800 | 640x640 | 559x559 | 560x560 | 9482 | 9782 [9782,9782] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=640&q=75 |
| square-800.png / thumb | 3440 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 752 | 1052 [1052,1052] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=96&q=75 |
| square-800.png / card | 3440 / 1 | 800x800 | 256x256 | 249x249 | 250x250 | 2664 | 2964 [2964,2964] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=256&q=75 |
| square-800.png / detail | 3440 / 1 | 800x800 | 640x640 | 559x559 | 560x560 | 9540 | 9840 [9840,9840] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=640&q=75 |
| square-800.webp / thumb | 3440 / 1 | 800x800 | 96x96 | 80x80 | 80x80 | 754 | 1054 [1054,1054] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=96&q=75 |
| square-800.webp / card | 3440 / 1 | 800x800 | 256x256 | 249x249 | 250x250 | 2610 | 2910 [2910,2910] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=256&q=75 |
| square-800.webp / detail | 3440 / 1 | 800x800 | 640x640 | 559x559 | 560x560 | 8702 | 9002 [9002,9002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=640&q=75 |
| portrait-1500.jpeg / thumb | 3440 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 848 | 1148 [1148,1148] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=96&q=75 |
| portrait-1500.jpeg / card | 3440 / 1 | 1500x2000 | 256x341 | 249x333 | 250x250 | 2766 | 3066 [3066,3066] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=256&q=75 |
| portrait-1500.jpeg / detail | 3440 / 1 | 1500x2000 | 640x853 | 559x746 | 560x560 | 10036 | 10336 [10336,10336] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=640&q=75 |
| portrait-1500.png / thumb | 3440 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 932 | 1232 [1232,1232] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=96&q=75 |
| portrait-1500.png / card | 3440 / 1 | 1500x2000 | 256x341 | 249x333 | 250x250 | 2976 | 3276 [3276,3276] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=256&q=75 |
| portrait-1500.png / detail | 3440 / 1 | 1500x2000 | 640x853 | 559x746 | 560x560 | 10416 | 10716 [10716,10716] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=640&q=75 |
| portrait-1500.webp / thumb | 3440 / 1 | 1500x2000 | 96x128 | 80x106 | 80x80 | 856 | 1156 [1156,1156] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=96&q=75 |
| portrait-1500.webp / card | 3440 / 1 | 1500x2000 | 256x341 | 249x333 | 250x250 | 2934 | 3234 [3234,3234] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=256&q=75 |
| portrait-1500.webp / detail | 3440 / 1 | 1500x2000 | 640x853 | 559x746 | 560x560 | 10004 | 10304 [10304,10304] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=640&q=75 |
| landscape-4000.jpeg / thumb | 3440 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 654 | 954 [954,954] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=96&q=75 |
| landscape-4000.jpeg / card | 3440 / 1 | 4000x3000 | 256x192 | 249x187 | 250x250 | 1868 | 2168 [2168,2168] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=256&q=75 |
| landscape-4000.jpeg / detail | 3440 / 1 | 4000x3000 | 640x480 | 559x419 | 560x560 | 6890 | 7190 [7190,7190] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=640&q=75 |
| landscape-4000.png / thumb | 3440 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 708 | 1008 [1008,1008] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=96&q=75 |
| landscape-4000.png / card | 3440 / 1 | 4000x3000 | 256x192 | 249x187 | 250x250 | 1956 | 2256 [2256,2256] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=256&q=75 |
| landscape-4000.png / detail | 3440 / 1 | 4000x3000 | 640x480 | 559x419 | 560x560 | 6994 | 7294 [7294,7294] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=640&q=75 |
| landscape-4000.webp / thumb | 3440 / 1 | 4000x3000 | 96x72 | 80x60 | 80x80 | 666 | 966 [966,966] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=96&q=75 |
| landscape-4000.webp / card | 3440 / 1 | 4000x3000 | 256x192 | 249x187 | 250x250 | 1870 | 2170 [2170,2170] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=256&q=75 |
| landscape-4000.webp / detail | 3440 / 1 | 4000x3000 | 640x480 | 559x419 | 560x560 | 6702 | 7002 [7002,7002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=640&q=75 |
| square-800.jpeg / thumb | 3440 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2624 | 2924 [2924,2924] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=256&q=75 |
| square-800.jpeg / card | 3440 / 2 | 800x800 | 640x640 | 250x250 | 250x250 | 9482 | 9782 [9782,9782] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=640&q=75 |
| square-800.jpeg / detail | 3440 / 2 | 800x800 | 800x800 | 373x373 | 560x560 | 13090 | 13390 [13390,13390] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.jpeg&w=1200&q=75 |
| square-800.png / thumb | 3440 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2664 | 2964 [2964,2964] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=256&q=75 |
| square-800.png / card | 3440 / 2 | 800x800 | 640x640 | 250x250 | 250x250 | 9540 | 9840 [9840,9840] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=640&q=75 |
| square-800.png / detail | 3440 / 2 | 800x800 | 800x800 | 373x373 | 560x560 | 12962 | 13262 [13262,13262] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.png&w=1200&q=75 |
| square-800.webp / thumb | 3440 / 2 | 800x800 | 256x256 | 80x80 | 80x80 | 2610 | 2910 [2910,2910] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=256&q=75 |
| square-800.webp / card | 3440 / 2 | 800x800 | 640x640 | 250x250 | 250x250 | 8702 | 9002 [9002,9002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=640&q=75 |
| square-800.webp / detail | 3440 / 2 | 800x800 | 800x800 | 373x373 | 560x560 | 12748 | 13048 [13048,13048] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dsquare-800.webp&w=1200&q=75 |
| portrait-1500.jpeg / thumb | 3440 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2766 | 3066 [3066,3066] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=256&q=75 |
| portrait-1500.jpeg / card | 3440 / 2 | 1500x2000 | 640x853 | 250x333 | 250x250 | 10036 | 10336 [10336,10336] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=640&q=75 |
| portrait-1500.jpeg / detail | 3440 / 2 | 1500x2000 | 1200x1600 | 560x746 | 560x560 | 22470 | 22770 [22770,22770] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.jpeg&w=1200&q=75 |
| portrait-1500.png / thumb | 3440 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2976 | 3276 [3276,3276] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=256&q=75 |
| portrait-1500.png / card | 3440 / 2 | 1500x2000 | 640x853 | 250x333 | 250x250 | 10416 | 10716 [10716,10716] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=640&q=75 |
| portrait-1500.png / detail | 3440 / 2 | 1500x2000 | 1200x1600 | 560x746 | 560x560 | 23070 | 23370 [23370,23370] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.png&w=1200&q=75 |
| portrait-1500.webp / thumb | 3440 / 2 | 1500x2000 | 256x341 | 80x106 | 80x80 | 2934 | 3234 [3234,3234] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=256&q=75 |
| portrait-1500.webp / card | 3440 / 2 | 1500x2000 | 640x853 | 250x333 | 250x250 | 10004 | 10304 [10304,10304] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=640&q=75 |
| portrait-1500.webp / detail | 3440 / 2 | 1500x2000 | 1200x1600 | 560x746 | 560x560 | 21358 | 21658 [21658,21658] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dportrait-1500.webp&w=1200&q=75 |
| landscape-4000.jpeg / thumb | 3440 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1868 | 2168 [2168,2168] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=256&q=75 |
| landscape-4000.jpeg / card | 3440 / 2 | 4000x3000 | 640x480 | 250x187 | 250x250 | 6890 | 7190 [7190,7190] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=640&q=75 |
| landscape-4000.jpeg / detail | 3440 / 2 | 4000x3000 | 1200x900 | 560x420 | 560x560 | 16566 | 16866 [16866,16866] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.jpeg&w=1200&q=75 |
| landscape-4000.png / thumb | 3440 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1956 | 2256 [2256,2256] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=256&q=75 |
| landscape-4000.png / card | 3440 / 2 | 4000x3000 | 640x480 | 250x187 | 250x250 | 6994 | 7294 [7294,7294] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=640&q=75 |
| landscape-4000.png / detail | 3440 / 2 | 4000x3000 | 1200x900 | 560x420 | 560x560 | 17342 | 17642 [17642,17642] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.png&w=1200&q=75 |
| landscape-4000.webp / thumb | 3440 / 2 | 4000x3000 | 256x192 | 80x60 | 80x80 | 1870 | 2170 [2170,2170] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=256&q=75 |
| landscape-4000.webp / card | 3440 / 2 | 4000x3000 | 640x480 | 250x187 | 250x250 | 6702 | 7002 [7002,7002] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=640&q=75 |
| landscape-4000.webp / detail | 3440 / 2 | 4000x3000 | 1200x900 | 560x420 | 560x560 | 16310 | 16610 [16610,16610] | 300 | http://localhost:3004/_next/image?url=%2Fapi%2Fimage%3Ffile%3Dlandscape-4000.webp&w=1200&q=75 |

## Limits

These simple, label-heavy assets compress differently from real photography. Fixture savings are not estimates of production transfer cost. Remote allow-list matching is unit-tested using a fake host; actual deployed optimizer access, cache/quota behaviour and live media metadata remain untested. No screen-reader/device claim applies to this image-delivery exercise.
