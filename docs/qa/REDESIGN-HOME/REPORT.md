# Home on phones and tablets

Version A now runs below 1024px. The hero keeps the owner’s heading, description, button label and destination. Phones show a custom description when set. Tablets also show the default description when space permits.

The shelf opens on the six curated sizes. Categories and needs follow the saved category order and share the category switch. The featured switch controls both the shelf and Surfex. Brands and the five ordering steps keep their own switches. Website settings have no separate control for reordering whole Home sections.

## Screenshots

[Overview](overview.jpg) · [All sections](sections.jpg) · [320px Kiswahili](small-sw.jpg) · [820px Kiswahili](tablet-sw.jpg) · [Landscape](landscape.jpg) · [Desktop](desktop.jpg)

[Version A on the left and local Home on the right](version-a.jpg). The first comparison led to a stronger tablet headline, a better landscape crop and fewer image requests. The second tightened the ordering list and kept the copy clear throughout loading. The announcement shown is saved local test content.

## Loading and interaction checks

Home measured **4.23 screens in both languages** at 390×844, including the footer. All three prices were visible. The eight initial image requests covered only visible content.

Three cold Chromium runs per language at 2× density, 4 Mbps down, 1 Mbps up, 150 ms latency and 4× CPU slowdown gave median hero decode times of **1.13 s EN and 1.06 s SW**. Home had zero measured layout shift. The shared search trigger registered 0.00029 in two runs. I left that component alone. The page height stayed fixed during slow scrolls at 320, 390 and 820px.

All 32 touch-emulation cases passed in EN and SW, with normal and reduced motion, at 320×568, 360×800, 390×844, 430×932, 844×390, 768×1024, 820×1180 and 1023×900. Checks included flicks, swipes, rotation, Back and video. Separate checks covered long copy, price links, size selection, keyboard navigation and Surfex quantities. No physical devices were used.

## Desktop and automated tests

Compared with setup `2660a1f2` at 1024, 1440 and 1920px in both languages. Home matched at rest, and the desktop slides animated. Logo timing and the local support button varied across captures. At 1920px I checked the settled logo row against a second original build and the rest against the initial capture. Both regions matched pixel for pixel.

The rotation suite passed 28/28. Its only change was the active-card selector. Typecheck, ESLint (17 existing warnings), 2,547 translations, 1,837 unit tests and the production build passed. Local Supabase only. Port 3406 stopped.
