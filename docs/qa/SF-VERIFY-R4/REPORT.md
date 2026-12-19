# SF-VERIFY-R4 · Shop by need

**PASS · 40 of 40 slide checks.** No accent clashes, overlapping text, cropped products, navigation failures or browser errors observed. No storefront changes.

![Five slides in English on desktop and phone](en-n.jpg)

## Combined build

Tested c525e9883973fbf16220de69edf8f4be2a97ada4 after merging setup/granular-workspace-2026-12-09. A fresh npm run build served the storefront on port 3002 with local Docker Supabase. Chromium covered English and Kiswahili at 1440 × 900 and 390 × 844 with normal and reduced motion. This was a local check of the released revision. All ten image hashes matched the [R4 inventory](../OWNER-R4-A/inventory.json).

## Slide review

Each slide links to its desktop product crop. Colours are the accent and lighter brand line. Clearances show the smallest horizontal gap between desktop text and the product group, then the smallest vertical gap below the phone button. The product bounds include shadows above 10/255 opacity.

| Slide | Brand line | Colours | Lowest contrast | Desktop / phone | Result and visual assessment |
| --- | --- | --- | ---: | ---: | --- |
| [Laundry](laundry.jpg) | Ozone · Tashu | #7aeaff / #c4f5ff | 10.37∶1 | 236 / 80 px | PASS · Cyan follows the pale Ocean Paradise can and the highlights on Ozone. |
| [Kitchen](kitchen.jpg) | Chap Chap | #ffca85 / #ffe1bd | 9.44∶1 | 176 / 60 px | PASS · Apricot echoes both Orange Fresh packs. The citrus lines remain outside the labels. |
| [Washroom](washroom.jpg) | Quack · Zero Stain | #ffe488 / #fff1b9 | 8.42∶1 | 307 / 94 px | PASS · Yellow picks up Zero Stain against the blue Quack bottle and tile pattern. |
| [Housekeeping](housekeeping.jpg) | Flax · Multix | #e0cfff / #e9dfff | 8.82∶1 | 261 / 80 px | PASS · Lavender repeats the Flax cap and print. The cooler glow sits comfortably beside Blue Fresh Multix. |
| [Personal care](personal.jpg) | Softi · Bubbles | #ffbada / #ffdaec | 8.95∶1 | 136 / 80 px | PASS · Pink follows the Rose pump and Bubblegum Punch label. The bubbles remain visible around the silhouettes. |

The label, button, active bar and motif shared the same computed accent on each slide. The glow used its translucent tint. Category, headline, brand and button bounds remained separate in all 40 views, including longer Kiswahili copy. All measured text passed the 4.5∶1 AA threshold. Ratios compare the computed foreground with the least favourable rendered pixel under each text range after temporarily making the text transparent.

**Linework check passed.** The product image was above the SVG in the stacking order. On the English normal-motion slides at both sizes, hiding the motif changed the surrounding background and zero of 1,150,596 opaque pack pixels beyond a two-level RGB tolerance. Black and white backdrops behind the image identified opaque pixels at the actual browser scale.

## Arrow motion

**PASS.** On the Laundry CTA, real pointer entry, pointer exit, Shift+Tab focus and Tab blur each triggered the same rightward motion in both languages and widths. Three frames of each triggered CSS animation were sampled at 78, 170 and 262 ms of 340 ms. The outgoing arrow centre travelled from 0.608 to 1.392 icon widths and the incoming copy from −0.392 to 0.392. The vertical centres stayed at 0.5. Reduced motion kept a stationary arrow. A mouse was used for hover at both widths and touch emulation for the phone navigation checks.

![Three frames per row in order of hover, unhover, focus and blur](en1440n-arrow.jpg)

[Arrow measurements](arrows.json) · [English phone](en390n-arrow.jpg) · [Kiswahili desktop](sw1440n-arrow.jpg) · [Kiswahili phone](sw390n-arrow.jpg)

## Scroll, controls and browser health

**PASS.** The scroll calculation and transition rules were unchanged from 18e794d. Wheel steps advanced through all five slides. Intermediate image opacities confirmed transitions. The pinned panel aligned under the 78 px desktop and 60 px phone headers. After the last slide, 240 px of scrolling moved the panel up 240 px. Reduced motion used static positioning. Next, previous and direct selection worked. No horizontal document overflow, console errors or page exceptions were recorded.

## Evidence

Each contact strip shows desktop and phone side by side. The traces include the active slide, positions, colours, contrast samples, action sequence and browser errors.

| Language and motion | Strip | Desktop | Phone |
| --- | --- | --- | --- |
| English · normal | [Five slides](en-n.jpg) | [Trace](en1440n.json) | [Trace](en390n.json) |
| English · reduced | [Five slides](en-r.jpg) | [Trace](en1440r.json) | [Trace](en390r.json) |
| Kiswahili · normal | [Five slides](sw-n.jpg) | [Trace](sw1440n.json) | [Trace](sw390n.json) |
| Kiswahili · reduced | [Five slides](sw-r.jpg) | [Trace](sw1440r.json) | [Trace](sw390r.json) |
