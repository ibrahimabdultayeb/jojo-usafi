# Shop By Need · Orange and pattern scale

Only `src/components/home/need-carousel.css` changed in the application. The Kitchen slide now uses a saturated orange for the button, eyebrow line, active bar, citrus drawing and glow. The smaller label and brand line use lighter orange shades for legibility. All five drawings extend farther around the products.

## Before and after

Full-size Kitchen comparisons show the new orange and the larger citrus rings.

| English · 1440 × 900 | Kiswahili · 390 × 844 |
| --- | --- |
| ![Before on desktop](before-en-2.jpg) | ![Before on phone](before-sw-2.jpg) |
| ![After on desktop](after-en-2.jpg) | ![After on phone](after-sw-2.jpg) |

### All five slides

[Desktop before](before-en.jpg) · [Desktop after](after-en.jpg)

![Updated English slides](after-en.jpg)

[Phone before](before-sw.jpg) · [Phone after](after-sw.jpg)

![Updated Kiswahili slides](after-sw.jpg)

| Category | Desktop EN | Phone SW |
| --- | --- | --- |
| Laundry | [Before](before-en-1.jpg) · [After](after-en-1.jpg) | [Before](before-sw-1.jpg) · [After](after-sw-1.jpg) |
| Kitchen | [Before](before-en-2.jpg) · [After](after-en-2.jpg) | [Before](before-sw-2.jpg) · [After](after-sw-2.jpg) |
| Washroom | [Before](before-en-3.jpg) · [After](after-en-3.jpg) | [Before](before-sw-3.jpg) · [After](after-sw-3.jpg) |
| Housekeeping | [Before](before-en-4.jpg) · [After](after-en-4.jpg) | [Before](before-sw-4.jpg) · [After](after-sw-4.jpg) |
| Handwash & Hygiene | [Before](before-en-5.jpg) · [After](after-en-5.jpg) | [Before](before-sw-5.jpg) · [After](after-sw-5.jpg) |

## Kitchen contrast

WCAG relative luminance ratios use the brighter blue endpoint #25579E as a conservative bound for text over the #0C2147 → #25579E gradient. The artwork and glow sit away from the text.

| Element | Foreground | Background | Contrast |
| --- | --- | --- | ---: |
| Category label | #FFC64F | Blue | 4.58:1 |
| Chap Chap brand line | #FFCF80 | Blue | 4.94:1 |
| Title and eyebrow | #FFFFFF | Blue | 7.15:1 |
| Slide count | #E8EEF6 | Blue | 6.13:1 |
| Button and arrow | #0A1B3D | #FF9514 | 7.73:1 |
| Button on hover or focus | #0A1B3D | #FFCF80 | 11.71:1 |
| Active bar | #FF9514 | Blue | 3.26:1 |
| Inactive bars | #BCD7F6 | Blue | 4.83:1 |

The solid orange clears 3:1 for control graphics. The label and brand tints keep all settled text above 4.5:1. The other four palettes are unchanged.

## Pattern coverage

The SVG width and height increased from 112% to 132% of the product square on desktop and to 122% on phones. Desktop uses a soft elliptical fade and a second horizontal fade to keep the linework on the product side. The phone uses a circular fade to leave breathing room above and below. The original 32% opacity, product placement and animation timings remain in place.

## Verification

Local Next.js builds used the merged baseline `b34738e` and CSS revision `a7c2368` with identical checked-in images. The separate product re-angling was still in progress. Recheck the silhouettes after those files land.

- Chromium tested all five slides at 1440 × 900 EN and 390 × 844 SW with normal and reduced motion. All 20 states passed on each build, with no horizontal overflow, console errors or page exceptions.
- Before and after measurements matched for text, buttons, product images, header, pinned area, controls, opacity and motion durations. The final masks reached transparency before the desktop text column and before the phone CTA and controls.
- Scrolling switched categories with intermediate opacity samples on every change. Reduced motion remained unpinned with bar selection. [Desktop transition](mid-en.jpg) · [Phone transition](mid-sw.jpg)
- Reduced-motion Kitchen captures are available for [desktop before](before-reduced-en.jpg), [desktop after](after-reduced-en.jpg), [phone before](before-reduced-sw.jpg) and [phone after](after-reduced-sw.jpg).

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | 851 keys in sync |
| `npm test --silent` | 1,026 tests in 101 files passed |
| `npm run build` | Passed with local fixtures |

The local read-only HTTP fixture used the repository catalogue snapshot on port 3003. Missing catalogue photo metadata produced SEO warnings during the build. The showcase loaded the actual local product artwork. The temporary servers were stopped by PID. No product assets, shared database, hosted data, Vault, push or deployment were involved in the changes.
