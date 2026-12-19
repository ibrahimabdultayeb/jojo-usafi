# MOB-NAV · Customer navigation

## Audit and device scores

### Before

Worst result across both languages and motion preferences at each height. A second row per device includes the browser bar. Search also uses 55% of that row's height. Scores start at 10. Counts and language codes are badges, not body copy.

| Viewport | Header | Menu | Search | Cart | Bar | Support* | Dock | Picker |
|---|---|---|---|---|---|---|---|---|
| 320×568 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 320×458 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 360×640 | 8 | 8 | 6 | 8 | 9 | 8 | 7 | 8 |
| 360×530 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 375×667 | 8 | 8 | 6 | 8 | 9 | 8 | 7 | 8 |
| 375×557 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 390×844 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 390×734 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 412×915 | 8 | 8 | 9 | 8 | 9 | 8 | 9 | 8 |
| 412×805 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 430×932 | 8 | 8 | 9 | 8 | 9 | 8 | 9 | 8 |
| 430×822 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 844×390 | 9 | 7 | 4 | 5 | 9 | 8 | 9 | 5 |
| 844×280 | 9 | 7 | 4 | 5 | 9 | 8 | 9 | 5 |
| 768×1024 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |
| 768×914 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |
| 820×1180 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |
| 820×1070 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |

## Issues and changes

### Baseline findings

- Header logo tap area measured 42px on phones. The header, chooser and drawer top lacked explicit inset handling. The drawer footer and picker guidance used 12px text. Short landscape exposed a nested category scroller and clipped the language picker.
- Search used a 14px tablet input and a narrow dropdown. With the keyboard up the landscape list measured 0px high. The dock obscured results on smaller phones. The 320×458 list measured just 37px.
- The cart's size labels and notes were under 14px. At heights up to 620px the entire drawer scrolled, putting the total and checkout out of view. At 844×280 the checkout bottom was 479px below the viewport.
- Announcement text measured 11–12px. The dock clipped cart wording through 375px in Kiswahili and had no reserved page-end space. The floating support button could cover the right edge of product links.
- *Local Docker does not expose WhatsApp. Support evidence uses the real SupportButton rendered in isolation with a non-navigating link and inserted only in the browser. The same fixture displays dictionary announcements because the local shop has a single override. No contact or store data was changed.

## Desktop pixel comparisons

## Browser evidence and checks
