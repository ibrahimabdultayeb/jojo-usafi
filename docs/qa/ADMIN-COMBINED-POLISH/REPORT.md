# Staff admin combined polish

**20 December 2026 · Theme B, Hugeicons and Segment filters**

The light pages and navy navigation work together at both widths. The most significant problem was a loading effect that made filter labels too faint. The labels now stay readable throughout the update. The phone menu also keeps the entire keyboard focus ring visible.

## What changed

| What staff could see or feel | Change | Result in the browser |
| --- | --- | --- |
| The date filters faded while the next results loaded. | Kept both layers at full strength and kept the loading state. | The label contrast rose from about 2.13:1 to 5.62:1 for an unselected option and from 2.34:1 to 6.92:1 for the selection. |
| The selected count looked very similar to the others. Some desktop sorting options were 36 px high. | Put the selected count in a blue badge with white text. Gave compact options the same minimum target as the larger ones. | The tested options measured at least 44 × 44 px. Arrow keys and End kept the selected item in view. |
| The white outline ran off the edge of the phone menu. Desktop links were 38 px high and the narrow rail used 40 px squares. | Moved the ring inside clipped links, enlarged the targets and realigned the branch lines. | Links and rail controls measured at least 44 × 44 px. The expanded menu still fits a 900 px tall desktop. |
| List search, filter and close symbols still used the old set. | Matched the admin icons and used a funnel for filters. Removed competing size rules. | Main toolbar icons are 20 px and compact marks are 16 px. The search box has a solid blue keyboard outline. |
| The clear-search control was 43 × 42 px. Applied filters were 36 px high and the desktop panel close button was 38 px wide. | Enlarged all three controls and the phone sign-in logo link. | At least 44 × 44 px each. |
| Opening an order meant tapping a 19 px line of text, or a 24 px link from Order Issues. Reports and Activity Log had 20 px and 40 px expanders. | Made the date part of the order link and enlarged the other controls. | All four now have at least 44 px of height. |

## Before and after

| Date filters | While waiting for results |
| --- | --- |
| Before | ![Faint labels during a slow change](before-1440-busy.jpg) |
| After | ![Full strength labels during the same change](after-1440-busy.jpg) |

| View | Before | After |
| --- | --- | --- |
| Orders · desktop, English | [Before](before-en1440-orders.jpg) | [After](after-en1440-orders.jpg) |
| Orders · phone, English, first two cards | [Before](before-en390-orders.jpg) | [After](after-en390-orders.jpg) |
| Sidebar · desktop, Kiswahili | [Before](before-1440-nav.jpg) | [After](after-1440-nav.jpg) |
| Menu focus · phone, Kiswahili | [Before](before-390-nav.jpg) | [After](after-390-nav.jpg) |
| Last filter selected by keyboard · phone, Kiswahili | [Before](before-390-last.jpg) | [After](after-390-last.jpg) |
| Search and applied filters · phone, Kiswahili | [Before](before-390-toolbar.jpg) | [After](after-390-toolbar.jpg) |
| Sort choices in the filter panel · desktop, Kiswahili | [Before](before-1440-orders-sort.jpg) | [After](after-1440-orders-sort.jpg) |
| Sign-in · phone, English | [Before](before-en390auth-signin.jpg) | [After](after-en390auth-signin.jpg) |

The pictures show the local test account. Customer names and phone numbers are masked. Close-ups show the specific controls at their original size.

## Contrast, keyboard and touch

Small text needs 4.5:1 and focus indicators need 3:1. The ratios below use the colours reported by the browser. The earlier loading ratios are estimates using the old 50% opacity over the light page.

| Item | Colours | Contrast |
| --- | --- | ---: |
| Filter label on white | `#55688A` on `#FFFFFF` | 5.62:1 |
| Selected label | `#164AA8` on `#E5EDFB` | 6.92:1 |
| Hovered label | `#0A1B3D` on `#EEF2F8` | 15.11:1 |
| Unselected count | `#55688A` on `#EEF2F8` | 5.01:1 |
| Selected count and filter total | `#FFFFFF` on `#1E5FD0` | 5.83:1 |
| Blue focus on white or on a selected option | `#1E5FD0` on `#FFFFFF` or `#E5EDFB` | 5.83:1 or 4.95:1 |
| Desktop and phone menu icons on the lightest navy | `#A9C1E4` or `#D6E3F5` on `#12336B` | 6.68:1 or 9.44:1 |
| White focus and icons on navy or active blue | `#FFFFFF` on `#12336B` or `#2559B5` | 12.27:1 or 6.61:1 |
| Sidebar count | `#0A1B3D` on `#E3ECFA` | 14.26:1 |

The navy links and sign-in logo use a white 2 px outline. Search, sign-in fields, the password reveal button, order links, bottom navigation and filter options showed blue 2 px outlines. At 1440 × 700, focusing the last sidebar link scrolled it clear of the fade, with 12 px to spare. The sidebar and card edge masks now inherit their colour. I found no remaining old dark-theme paint in the areas checked for this change.

## Pages checked

I used a local production build and signed in with a disposable staff account. Each pass covered **74 page visits** in Chromium at 1440 × 960 and 390 × 844 with touch emulation at the smaller size. No page scrolled sideways and there were no browser console errors or uncaught exceptions. Long filter rows scroll inside their own space.

- **English and Kiswahili at both widths** covered Orders, Order Issues, Inventory, Customers, Reports, Delivery Zones, Catalogue Sync, Media Library, Team & Permissions, Activity Log and Website.
- **Additional English checks at both widths** covered Overview, a single order, Products, a product editor, Cost Prices, a customer record, Website Journey, Store Settings, More, the kit, the missing-page screen, sign-in, forgot password, set password without a valid reset link and setup with the owner already configured.
- **Open filters** were checked in Kiswahili on Orders, Order Issues, Customers, Inventory, Team, Activity Log and Media Library. All 14 panels had controls at least 44 px in each direction, counting the clickable label for a checkbox. End selected and revealed the last option with the focus outline intact.
- **Automated checks** for contrast and button and link names found no violations on the English pages, Kiswahili Orders and Order Issues, or the 14 open panels. I also checked the colours of the overlapping filter layers directly and slowed the date change to inspect its loading state.

## For the teams rebuilding these pages

These files were left unchanged. Shared navigation and filter fixes apply wherever those controls are used.

| Area | What remains |
| --- | --- |
| Overview and its shared Website Journey controls | Several data links are 17–39 px high, a definitions control is 19 px and some rows are 42 px. The custom date arrow still uses the older 14 px icon. |
| Products | The editor’s cost expander is 32 px high. Search, sort and open controls still include 14 and 18 px icons from the old set. |
| Store Settings | The next-step link is 32 px high and desktop section links are 40–42 px. The page still uses older arrows, check and clock icons. The hidden logo file input is still in the tab order alongside the visible chooser button. Check for an invisible extra keyboard stop. |
| Single order | The customer and telephone links are 21 px high. |

## Verification

- Type checking, lint, all 1,133 tests in 119 files, all 1,736 translation keys and the production build passed. Lint reported three warnings in unchanged files, in QuickAdvance, PdpAddBar and PhotoZoom. There were no lint errors.
- The app ran on port 3014 with local Supabase at `127.0.0.1:54321` only. The server was stopped at the end. No orders or business settings were changed, no email was sent and the account password was left alone.
- The phone result is browser emulation. A physical phone and a screen reader were not tested. Coverage was limited to the displayed states and the interactions above.
