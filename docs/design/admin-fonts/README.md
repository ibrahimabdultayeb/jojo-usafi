# Jojo Usafi admin font comparison

[Open the four options side by side](index.html) · [See the Kiswahili customer page](geist-customer-sw-1440.png)

## Which font I would choose

**B · Geist.** I can read the currency and amount as one unit on the phone. At 390 px, Geist keeps **TZS 1,641,600** on one line at the original size. Plus Jakarta Sans also fits, but I find the commas and separate groups of digits clearer in Geist.

## How the four options compare

These are the widths of **TZS 1,257,800** in the Total spent card. A shorter width leaves more room for the amount. The last column describes the actual customer screenshots.

| Option | Desktop at 24 px | Phone at 20 px | How the figures and labels read together |
| --- | ---: | ---: | --- |
| Current · Manrope + Archivo | 183.9 px | 153.2 px | The heavy Archivo amount draws my eye away from the smaller Manrope label. On the phone, TZS sits alone above the digits. |
| A · Inter | 172.0 px | 143.4 px | The open shapes make the small labels clear. The figures are lighter, but the phone still puts TZS on its own line. |
| B · Geist | 161.6 px | 134.7 px | The straight strokes in the label carry through to the amount. The commas are easy to spot, even in the smaller order totals. |
| C · Plus Jakarta Sans | 159.8 px | 133.1 px | Rounded letters and digits make a softer pair. The amount fits on one line, with the closest spacing of these four samples. |

## How I measured the total

The local record for DEMO · Fatuma Mushi has eight orders and shows **TZS 1,641,600**. The images preserve that value. For a consistent comparison, I measured the requested **TZS 1,257,800** on a hidden, single line inside the same card in Chromium, including the space and commas. Widths are in CSS pixels, rounded to one decimal place.

The current card uses a 900 weight for the amount and 700 for its label. Each alternative uses one family throughout, with 600 for headings and large figures, 500 for labels and 400 for body text. All three keep the original sizes, give digits equal widths and use −0.01 em letter spacing on large figures. The comparison includes both the font and weight changes.

## Font licences and local data

[Manrope](https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt), [Archivo](https://github.com/google/fonts/blob/main/ofl/archivo/OFL.txt), [Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt), [Geist](https://github.com/google/fonts/blob/main/ofl/geist/OFL.txt) and [Plus Jakarta Sans](https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt) each use the **SIL Open Font License 1.1**. All five allow self-hosting. Keep each font’s copyright notice and licence with any distributed font files.

These are signed-in owner views from the local demo. Orders uses the DEMO search. Overview includes the local Alerts message “Data unavailable” and the sales cards further down the page. The alternatives ran only in the capture browser. The admin fonts are unchanged.
