# Mobile homepage audit · Hero, brands and Shop By Need

## Baseline · e802edf

Each rating starts at 10. The row uses the lowest observed score across English, Kiswahili and both motion preferences. The two heights represent the full window and the same window with 110 px removed. Hero and brand scores were the same at both heights. The evidence links show the longer Kiswahili copy. English captures use the same filenames with `en` in place of `sw`.

| Width | Heights | Hero | Logos | Needs full / short | Before captures |
| ---: | --- | ---: | ---: | --- | --- |
| 320 | 568 / 458 | 7 | 9 | 4 / 4 | [Hero + logos](before-320-568-sw-n-hero.jpg) · [Full](before-320-568-sw-n-need.jpg) · [Short](before-320-458-sw-n-need.jpg) |
| 360 | 640 / 530 | 7 | 9 | 5 / 5 | [Hero + logos](before-360-640-sw-n-hero.jpg) · [Full](before-360-640-sw-n-need.jpg) · [Short](before-360-530-sw-n-need.jpg) |
| 375 | 667 / 557 | 7 | 9 | 5 / 5 | [Hero + logos](before-375-667-sw-n-hero.jpg) · [Full](before-375-667-sw-n-need.jpg) · [Short](before-375-557-sw-n-need.jpg) |
| 390 | 844 / 734 | 7 | 9 | 9 / 7 | [Hero + logos](before-390-844-sw-n-hero.jpg) · [Full](before-390-844-sw-n-need.jpg) · [Short](before-390-734-sw-n-need.jpg) |
| 412 | 915 / 805 | 7 | 9 | 9 / 9 | [Hero + logos](before-412-915-sw-n-hero.jpg) · [Full](before-412-915-sw-n-need.jpg) · [Short](before-412-805-sw-n-need.jpg) |
| 430 | 932 / 822 | 7 | 9 | 9 / 9 | [Hero + logos](before-430-932-sw-n-hero.jpg) · [Full](before-430-932-sw-n-need.jpg) · [Short](before-430-822-sw-n-need.jpg) |
| 844 | 390 / 280 | 6 | 10 | 7 / 6 | [Hero + logos](before-844-390-sw-n-hero.jpg) · [Full](before-844-390-sw-n-need.jpg) · [Short](before-844-280-sw-n-need.jpg) |
| 768 | 1024 / 914 | 7 | 10 | 10 / 10 | [Hero + logos](before-768-1024-sw-n-hero.jpg) · [Full](before-768-1024-sw-n-need.jpg) · [Short](before-768-914-sw-n-need.jpg) |
| 820 | 1180 / 1070 | 7 | 10 | 10 / 10 | [Hero + logos](before-820-1180-sw-n-hero.jpg) · [Full](before-820-1180-sw-n-need.jpg) · [Short](before-820-1070-sw-n-need.jpg) |

### Deductions

- **Hero** lost one point for 10–12.5 px stand text, one for 30–36 px circular targets and one for spacing. The invisible product hit area helped, but did not enlarge the visible link above it. The list pushed the products below 676 px of copy on the narrowest SW page. The wider stacked block left an empty right column. At 844 landscape the 1,126 px hero also lost one point for the landscape layout.
- **Logos** lost one point on phones for the 44 px gaps relative to 60–97 px marks. The loop travelled about 80 px/s. Link heights cleared 44 px. The strip was clipped intentionally, without sideways page overflow.
- **Shop By Need** lost one point for narrow indicators on portrait phones (16–37 px). Below 680 px high, portrait scrolling skipped the whole sequence (−2) and the controls were below the fold (−2). The 320 px heading also wrapped its count (−1). At 390 × 734 the SW pin was 22 px too tall, with no bottom clearance (spacing and home-indicator risk, −2). Tablet portrait already fitted. In landscape, the vertical layout broke (−1), hid controls (−2) and left just a 123 px product square at 280 px high (−1).
- Neither language showed document-level horizontal overflow. Browser controls are simulated by resizing the viewport. This is local Playwright Chromium evidence.
