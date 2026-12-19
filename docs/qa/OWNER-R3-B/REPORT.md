# Shop By Need · One blue palette

The five gradients now brighten from navy toward brand blue through Washroom, then ease back toward navy. The same 110° gradient and soft product halo carry across the sequence. Only the five colour rules and the halo colours changed in `src/components/home/need-carousel.css`.

## Desktop · English · 1440 × 900 per slide

**Before** · [Full strip](before-en.jpg)

![Original desktop colours](before-en.jpg)

**After** · [Full strip](after-en.jpg)

![Updated desktop colours](after-en.jpg)

## Phone · Kiswahili · 390 × 844 per slide

**Before** · [Full strip](before-sw.jpg)

![Original phone colours](before-sw.jpg)

**After** · [Full strip](after-sw.jpg)

![Updated phone colours](after-sw.jpg)

## Colours and contrast

| Slide | Start | End | Halo centre | White | #E8EEF6 | #BCD7F6 bars |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Laundry | #0A1B3D | #224F92 | #B6DEFF | 8.07:1 | 6.92:1 | 5.45:1 |
| Kitchen | #0C2147 | #25579E | #C4E3FF | 7.15:1 | 6.13:1 | 4.83:1 |
| Washroom | #0F2752 | #2B5FAE | #B5D8FF | 6.27:1 | 5.37:1 | 4.23:1 |
| Housekeeping | #0E244D | #2959A5 | #C6D5FF | 6.85:1 | 5.87:1 | 4.63:1 |
| Handwash & Hygiene | #0B1F44 | #245296 | #BFDFFF | 7.71:1 | 6.61:1 | 5.21:1 |

The halo centre uses 60% opacity. All five fade through #91C4FF at 22% opacity to transparent. The halo stays behind the products. The decorative green line and the product shadows are unchanged.

The table uses WCAG relative luminance against the brighter gradient endpoint, a conservative bound for settled text. The lowest supporting-text ratio is 5.37:1, above the 4.5:1 AA threshold. The navy CTA text measures 16.98:1 on white and 14.54:1 on hover. Enabled indicator graphics exceed 3:1.

## Motion and layout verification

[Desktop mid-transition](mid-en.jpg) · [Phone mid-transition](mid-sw.jpg)

Playwright Chromium compared local Next.js builds of `1dc73bd` and `281be01` on port 3003. Each build used the same checked-in catalogue snapshot through a read-only local HTTP fixture. Each strip combines five native viewport captures. The product images are the existing files, including green Softi. Recheck the new artwork when the separate picture update lands.

- All 20 states per build matched across five categories, two viewport and language pairs, and both motion settings. Measured header, pin, copy, heading, CTA, image and control bounds matched to the nearest CSS pixel. No horizontal overflow, page errors or console errors.
- Scrolling through all four switches at each size showed outgoing and incoming background opacity changing in opposite directions. The existing 500 ms easing remained intact. In the desktop Kitchen to Washroom switch the incoming opacity progressed from 0 to 0.22 to 0.63 before settling at 1.
- Reduced motion stayed unpinned. All five bar selections settled within two animation frames under the site's existing 0.01 ms override. The carousel component, scroll mapping and timing rules have no diff.

## Project checks

The full worktree passed all five commands at `281be01`. The preliminary source-only build copy lacked some test fixtures and imports. The results below use the complete repository.

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | 851 keys in sync |
| `npm test --silent` | 1,026 tests passed across 101 files |
| `npm run build` | Passed with local fixtures |

The stocked fixture omitted catalogue photo metadata, so the build logged missing-image SEO warnings. The showcase artwork loaded from its own local files. No hosted database, shared Docker database, Vault, push or deployment was used. All temporary servers were stopped by process ID.
