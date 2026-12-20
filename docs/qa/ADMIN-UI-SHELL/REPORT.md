# Staff sidebar

All 14 Owner links fit at 1440 × 900 without scrolling. The last link used to end 111 px below the expanded list and 91 px below the rail. It now clears the bottom by 95 and 96 px respectively. The list stays scrollable on shorter screens without a native scrollbar against the icons.

## Before and after

| Screen | Expanded | Collapsed |
|---|---|---|
| 1440 × 900 | [Before](1440-expanded-before.jpg) · [After](1440-expanded-after.jpg) | [Before](1440-rail-before.jpg) · [After](1440-rail-after.jpg) |
| 2560 × 1440 | [Before](2560-expanded-before.jpg) · [After](2560-expanded-after.jpg) | [Before](2560-rail-before.jpg) · [After](2560-rail-after.jpg) |

The larger screenshots are scaled down for the report. The browser hid native chrome in the full-page comparisons. The short-screen checks below used classic scrollbars.

## Short screens and Kiswahili

At 1366 × 768 the expanded list scrolls 57 px and the rail scrolls 50 px. A soft fade marks each edge with more content. Compare the [expanded start](1366-expanded-start.jpg) and [end](1366-expanded-end.jpg), and the [rail start](1366-rail-start.jpg) and [end](1366-rail-end.jpg).

The [276 px sidebar](expanded-sw.jpg) keeps folding sections with 38 px rows. The 72 px rail has 40 × 40 targets, group dividers, corner counts and [labels on hover or keyboard focus](tooltip-sw.jpg). Open the [avatar menu](account-sw.jpg) for the profile and sign-out action. The local account had 5 orders and 3 issues. Counts come from the workspace.

## Verification

- Tested production builds of 10c343c2 and 1c4f99e6 on port 3012 with local Supabase at 127.0.0.1:54321. Signed in as the existing disposable Owner. No password change, sign-out submission, orders or emails.
- Passed all 32 desktop combinations across 1366 × 768, 1440 × 900, 1920 × 1080 and 2560 × 1440, both modes, English and Kiswahili, normal and reduced motion.
- Windows Chromium with classic scrollbars reserved 15 px in a control and zero in the sidebar. Wheel, touch swipes and keyboard reached Website. Tab reached the account and sign-out. Escape dismissed the menu. Reload, cookie and local storage preserved the selection. Normal toggles sampled 19 widths. Reduced motion jumped directly between endpoints. No gap appeared between sidebar and content.
- The 390 × 844 and 768 × 1024 Sheets opened by touch and keyboard, kept 44 px links and closed with Escape.
- Overview matched at every pixel outside the sidebar in all eight size and mode comparisons after matching widths, hiding the moving background on both builds and moving the pointer off the tooltip. Normal-motion captures varied by up to two RGB levels. No main page files changed.
- TypeScript, ESLint, translation checks (915 keys), 1,043 tests and the production build passed. Existing build warnings remain.

Adapted the free [React Bits Warm Tooltip](https://reactbits.dev/micro/warm-tooltip). The raw WarmTooltip-TS-TW registry file is in docs/reference/reactbits and the attribution is in THIRD_PARTY_NOTICES.md. No new dependency.
