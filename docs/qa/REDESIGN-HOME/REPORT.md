# Home on phones and tablets

[Overview](overview.jpg) · [Full page](sections.jpg) · [320px Kiswahili](small-sw.jpg) · [820px Kiswahili](tablet-sw.jpg) · [Landscape](landscape.jpg) · [Desktop](desktop.jpg) · [Version A beside Home](version-a.jpg)

The announcement in these screenshots is local test content.

## What changed below 1024px

- **[Hero wall at 4×](wall.png)** — Before above, after below. Lighting follows the floor, so extra lines of owner copy leave the blend in place. The photo fades in gradually across the full width. At 390px the largest average channel change over the first four rows fell from 3.33 to 0.85 levels out of 255.
- **[Shop by Need](needs.png)** — Before above, after below. Each drawing has stronger strokes, its own placement and a brighter glow behind the products. The art stops below the text. The lowest measured contrast across 80 cards was **7.16:1**.
- **[Surfex](player.png)** — Before on the left. The centred button starts a muted player. Controls fade during playback and remain visible for keyboard focus. The supplied clip has no audio or captions, so the sound control reads “No audio” or “Bila sauti”. No video downloaded before Play, including with data saving on. Touch, keyboard, pause and replay passed. The shorter [retry message](retry.png) stayed clear of Play in 20 interrupted downloads.
- **[Spacing and quantities](controls.png)** — Reduced the gap above the shelf by 8px. Balanced headings and improved wrapping in product names, descriptions and ordering steps. Reserved 120px for the Surfex quantity control. Across 6,250 frame samples, no quantity control covered a price or name. Shelf heights and row positions differed by **0px**.

## Measurements

[Wall samples](wall-samples.csv) cover 192 combinations of 16 viewports, EN and SW, default and long copy, and 1× to 3× density. With copy hidden but its space preserved, I measured adjacent pixel rows with and without the photo. The photo added **at most 1/255** to any channel across 181,728 columns. In 42 cases the crop put the edge outside the visible wall.

At 390×844 Home fills 4.24 screens in EN and 4.25 in SW, including the footer. All three prices are visible immediately. Median hero decode was **1.03s EN and 1.02s SW**, with zero measured layout shift over three cold runs per language at 2× density, 4 Mbps down, 1 Mbps up, 150ms latency and 4× CPU slowdown.

## Local verification

Chromium touch emulation passed 32/32 Home cases at 320×568, 360×800, 390×844, 430×932, 844×390, 768×1024, 820×1180 and 1023×900, both languages and motion settings. Checks covered scrolling, swipes, rotation, Back, price links and size selection. The unchanged rotation suite passed 28/28 in isolation. One 744px shelf check failed earlier during parallel runs.

Settled desktop captures matched setup `57c93feb` pixel for pixel at 1024, 1440 and 1920px in both languages. The logo row and native video controls varied between captures. The final 1920px SW comparison used a separate repeat. Slides and logos animated, with desktop video scrubbing enabled.

Typecheck, ESLint (17 existing warnings), 2,553 translation keys and production build passed. All 1,841 unit tests passed on their own. Two source scans timed out during a concurrent build. Local Supabase only. Port 3406 stopped. Testing used emulation only. Nothing was deployed.

## Website settings

Hero copy and links remain editable. The shelf and Surfex share the featured switch. Categories and needs share the category switch and saved category order. Brands and ordering have separate switches. Settings do not support reordering whole sections.
