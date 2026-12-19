# Mobile homepage · Hero, brands and Shop By Need

**Desktop result** — zero changed pixels in all 12 section comparisons. The only shipping changes are mobile rules in `src/views/showroom.css` and `src/components/home/need-carousel.css`. No admin, navigation, product data or image changes.

## Ratings

Scores use the [mobile plan](../../plans/MOBILE-RESPONSIVE-PLAN.md) and the worse outcome across languages and motion modes for each viewport. The summary averages the 18 viewport ratings. The logo scores include a two-point touch-drag deduction found in targeted follow-up testing, applied consistently to both builds. The initial visual audit in `7a831b32` predated that finding.

| Width | Heights | Hero | Logos | Shop By Need at full height | Shop By Need at shorter height |
| ---: | --- | --- | --- | --- | --- |
| 320 | 568 and 458 | 7 → 10 | 7 → 8 | 4 → 10 | 4 → 10 |
| 360 | 640 and 530 | 7 → 10 | 7 → 8 | 5 → 10 | 5 → 10 |
| 375 | 667 and 557 | 7 → 10 | 7 → 8 | 5 → 10 | 5 → 10 |
| 390 | 844 and 734 | 7 → 10 | 7 → 8 | 9 → 10 | 7 → 10 |
| 412 | 915 and 805 | 7 → 10 | 7 → 8 | 9 → 10 | 9 → 10 |
| 430 | 932 and 822 | 7 → 10 | 7 → 8 | 9 → 10 | 9 → 10 |
| 844 | 390 and 280 | 6 → 10 | 8 → 8 | 7 → 10 | 6 → 10 |
| 768 | 1024 and 914 | 7 → 10 | 8 → 8 | 10 → 10 | 10 → 10 |
| 820 | 1180 and 1070 | 7 → 10 | 8 → 8 | 10 → 10 | 10 → 10 |
| **Mean** | **18 viewports** | **6.9 → 10** | **7.3 → 8** | **7.4 → 10 across both heights** | |

## Audit findings and changes

**Hero.** The 30–36 px circular links above the products were smaller than the 44 px touch target. The list had 10–12.5 px body text and 41 px rows on tablets. The list also pushed the panorama below 676 px of copy at 320 px in Kiswahili. These cost one point each for controls, typography and spacing. At 844 px, the 1,126 px tall landscape composition lost one more point. The phone now shows the products immediately after the shopping links, followed by the list. Tablet copy and the list sit side by side above the scene. The smallest CTA and cue heights are 44 px, list links are at least 48 px, and body and pack-size text are at least 14 px. The existing backdrop and product layers keep their shared coordinates.

**Brand logos.** The old 44 px gaps between 60–97 px marks cost a spacing point on phones. Gaps now adapt between 22 and 40 px. Link height rose from 52 to 56 px. The continuous loop ran at 79–81 CSS px/s without page overflow. Reduced motion now uses one native, swipeable row. At 320, 390, 768 and 844 px it stayed still until swiped, then moved 119, 149, 308 and 339 px respectively.

**Remaining logo issue.** The automatic loop travels smoothly, but a horizontal drag starting on a moving logo can stop tracking after the first pointer move. The shared JavaScript cancels the drag when the link loses implicit pointer capture to the loop. The two-point deduction reflects that normal-motion issue. The CSS-only scope leaves that event handler unchanged. A follow-up should distinguish capture transfers from a genuine cancellation and repeat the touch tests.

**Shop By Need.** The original indicator widths on portrait phones were 16–37 px (−1). At 320–375 px the page could scroll past the entire sequence (−2) and controls fell below the screen (−2). The 320 px count also wrapped (−1). At 390 × 734 the SW pin was 22 px too tall and left no bottom clearance (−2 for spacing and indicator risk). Landscape hid controls (−2) and kept a broken vertical stack (−1), with only a 123 px product square at 280 px height (−1). Tablet portrait already fitted.

The new layout reserves room for the controls, safe area and text before sizing the product square. Portrait scrolls through all five stops. On the narrowest screens arrows flank the picture. Landscape uses an unpinned, side-by-side carousel. The section compensates for the following shelf's 32 px negative margin. Recheck that boundary when the adjacent worker's changes land.

## Capture index

[320 × 458 before](before-320-458-sw-n-need.jpg) · [After](after-320-458-sw-n-need.jpg) · [Landscape before](before-844-280-sw-n-need.jpg) · [After](after-844-280-sw-n-need.jpg)

Each row links the SW Hero and logo strip and the two visible heights for Shop By Need. The EN files sit alongside them with `en` replacing `sw`. The Hero captures include content below the fold. The slide captures start below the sticky header and stop at the bottom of the viewport.

| Width | Hero + logos | Full height | Browser bar visible |
| ---: | --- | --- | --- |
| 320 | [Before](before-320-568-sw-n-hero.jpg) · [After](after-320-568-sw-n-hero.jpg) | [Before](before-320-568-sw-n-need.jpg) · [After](after-320-568-sw-n-need.jpg) | [Before](before-320-458-sw-n-need.jpg) · [After](after-320-458-sw-n-need.jpg) |
| 360 | [Before](before-360-640-sw-n-hero.jpg) · [After](after-360-640-sw-n-hero.jpg) | [Before](before-360-640-sw-n-need.jpg) · [After](after-360-640-sw-n-need.jpg) | [Before](before-360-530-sw-n-need.jpg) · [After](after-360-530-sw-n-need.jpg) |
| 375 | [Before](before-375-667-sw-n-hero.jpg) · [After](after-375-667-sw-n-hero.jpg) | [Before](before-375-667-sw-n-need.jpg) · [After](after-375-667-sw-n-need.jpg) | [Before](before-375-557-sw-n-need.jpg) · [After](after-375-557-sw-n-need.jpg) |
| 390 | [Before](before-390-844-sw-n-hero.jpg) · [After](after-390-844-sw-n-hero.jpg) | [Before](before-390-844-sw-n-need.jpg) · [After](after-390-844-sw-n-need.jpg) | [Before](before-390-734-sw-n-need.jpg) · [After](after-390-734-sw-n-need.jpg) |
| 412 | [Before](before-412-915-sw-n-hero.jpg) · [After](after-412-915-sw-n-hero.jpg) | [Before](before-412-915-sw-n-need.jpg) · [After](after-412-915-sw-n-need.jpg) | [Before](before-412-805-sw-n-need.jpg) · [After](after-412-805-sw-n-need.jpg) |
| 430 | [Before](before-430-932-sw-n-hero.jpg) · [After](after-430-932-sw-n-hero.jpg) | [Before](before-430-932-sw-n-need.jpg) · [After](after-430-932-sw-n-need.jpg) | [Before](before-430-822-sw-n-need.jpg) · [After](after-430-822-sw-n-need.jpg) |
| 844 | [Before](before-844-390-sw-n-hero.jpg) · [After](after-844-390-sw-n-hero.jpg) | [Before](before-844-390-sw-n-need.jpg) · [After](after-844-390-sw-n-need.jpg) | [Before](before-844-280-sw-n-need.jpg) · [After](after-844-280-sw-n-need.jpg) |
| 768 | [Before](before-768-1024-sw-n-hero.jpg) · [After](after-768-1024-sw-n-hero.jpg) | [Before](before-768-1024-sw-n-need.jpg) · [After](after-768-1024-sw-n-need.jpg) | [Before](before-768-914-sw-n-need.jpg) · [After](after-768-914-sw-n-need.jpg) |
| 820 | [Before](before-820-1180-sw-n-hero.jpg) · [After](after-820-1180-sw-n-hero.jpg) | [Before](before-820-1180-sw-n-need.jpg) · [After](after-820-1180-sw-n-need.jpg) | [Before](before-820-1070-sw-n-need.jpg) · [After](after-820-1070-sw-n-need.jpg) |

Reduced motion at 390 × 734 in [English](after-390-734-en-r-need.jpg) and [Kiswahili](after-390-734-sw-r-need.jpg).

## Desktop pixel comparison

Matched local English pages on `e802edf` and `e65263af`. The browser used reduced motion, waited for fonts and images, aligned each section and disabled animations during capture. Compared the uncompressed RGB channels of each pixel in the lossless PNGs before exporting the smaller JPEGs. The Need reference shows the first slide. A zero means no RGB pixel differed.

| Viewport | Hero | Logos | Shop By Need |
| --- | ---: | ---: | ---: |
| 1024 × 768 | 0 · [before](before-1024-hero.jpg) / [after](after-1024-hero.jpg) | 0 · [before](before-1024-brands.jpg) / [after](after-1024-brands.jpg) | 0 · [before](before-1024-need.jpg) / [after](after-1024-need.jpg) |
| 1280 × 800 | 0 · [before](before-1280-hero.jpg) / [after](after-1280-hero.jpg) | 0 · [before](before-1280-brands.jpg) / [after](after-1280-brands.jpg) | 0 · [before](before-1280-need.jpg) / [after](after-1280-need.jpg) |
| 1440 × 900 | 0 · [before](before-1440-hero.jpg) / [after](after-1440-hero.jpg) | 0 · [before](before-1440-brands.jpg) / [after](after-1440-brands.jpg) | 0 · [before](before-1440-need.jpg) / [after](after-1440-need.jpg) |
| 1920 × 1080 | 0 · [before](before-1920-hero.jpg) / [after](after-1920-hero.jpg) | 0 · [before](before-1920-brands.jpg) / [after](after-1920-brands.jpg) | 0 · [before](before-1920-need.jpg) / [after](after-1920-need.jpg) |

## Verification

- Playwright Chromium ran 72 configurations per build, using mobile and touch emulation at DPR 3 for phones and DPR 2 for tablets. Each device ran at both heights, in EN and SW, with normal and reduced motion. The shorter height models browser chrome. This was emulation, not a physical phone test.
- The final checks covered 360 slide states, including wheel steps on all 32 pinned configurations. All reached the last slide and released. Standalone touch swipes also reached the fifth category and released at 320 × 458, 360 × 640, 390 × 734 and 768 × 1024. At 844 × 280 the page scrolls freely and the carousel uses taps.
- No horizontal document overflow, page exceptions or console errors occurred in the final matrix. The minimum progress target was 44 px. The smallest picture square was 153 px. Controls extended past the viewport in 32 baseline configurations and zero after. The harness finished transitions programmatically for settled layout measurements. Separate touch runs used the actual timing.
- Seven additional SW checks aligned the scene below the header and confirmed that all three stand circles received hits. Tapping Next selected card two, then tapping bar four selected card four. A 20 px simulated bottom inset moved the controls by 20 px at 320, 390, 768 and 844 px. A temporary support-button footprint checked clearance without sending a message.
- All JPEGs are under 150,000 bytes. The local build used the repository catalogue snapshot through a temporary loopback fixture. Missing catalogue photo metadata caused product SEO warnings on the server. The Hero and category artwork used the real local assets.

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | 851 keys in sync |
| `npm test --silent` | 1,026 tests in 101 files passed |
| `npm run build` | Passed with the local fixture |

No hosted database, shared Docker database, Vault, push or deployment was used. Local listeners on port 3003 were stopped by process ID.
