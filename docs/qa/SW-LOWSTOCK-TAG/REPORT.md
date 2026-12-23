# Kiswahili low-stock tag on the small product card · 23 December 2026

**Result.** *Zimebaki {count}* does not fit the compact FamilyCard's photo tag on 3-per-row phones, so it was not applied. The card now says ***{count} tu*** ("only N"), e.g. *3 tu*. It fits at every width checked, for every count 1–19, on all 48 products. Only `product.leftShort` in `sw.ts` changed. The card's design, the English and the admin's own stock wording (*Zipo {count}*, `admin.amend.available`) are unchanged.

## Why *{count} tu*

- It still says "only N left". *Tu* means "only", the same word that ends the product page's full note *Zimebaki {count} tu* (`product.onlyLeft`), so the card reads as a short form of it. Shop Kiswahili uses this pattern in short notes, for example *siku 3 tu*.
- It is the shortest wording that keeps the warning. The old *Zipo {count}* means only "N are here".
- It has no verb prefix that has to agree with the number. *Zimebaki 1* and *Zipo 1* should be *Imebaki 1* and *Ipo 1*. Low stock can mean 1.
- Fallback: *Ni {count} tu* also fits everywhere, with about 10px spare at 360. It is listed for the native reviewer. *Baki {count}* fits but is not natural on its own.

## Measurements

[`fit.mjs`](fit.mjs) uses `/dev/family-card?lang=sw&stock=1` on the local dev server on port 3407 with the local database. It sets every one of the 48 compact cards, so every pack shape is covered, to each wording and each count 1–19. It then measures the tag against the following:

- **wrap:** one line, 20px tall, with the text inside its own pill;
- **the plus:** the tag's edge and text stay left of the plus's 44px button. This is stricter than the 36px blue circle;
- **the bottle:** no overlap with the measured pack outline (`card-frames.json`), including the cap;
- **the open quantity control:** with motion on, the check adds one and removes it again on a real low-stock card, frame by frame. Whenever the tag is visible, the pill's painted edge must be to the right of the tag. The tag is hidden while the control is open.

Spare space in px at the tightest count. Negative means the tag overlaps.

| Wording | Width | Card | Widest tag | Before the + button | Clear of the bottle | Clear of the open control | Result |
|---|---:|---:|---:|---:|---:|---:|---|
| **{count} tu** (applied) | 360 | 104 | 29.5 | 22.5 | 15.1 | 26.5 | fits |
| | 375 | 109 | 29.5 | 27.5 | 15.4 | 31.5 | fits |
| | 390 | 114 | 29.5 | 28.5 | 15.6 | 32.5 | fits |
| | 430 | 127.3 | 29.5 | 41.8 | 16.3 | 45.8 | fits |
| Zimebaki {count} (suggested) | 360 | 104 | 52 (text 64.7) | **−12.7** | 15.1 | **−1.5** | text spills out and runs under the + |
| | 375 | 109 | 57 (text 64.7) | **−7.7** | 15.4 | 3.5 | runs under the + |
| | 390 | 114 | 62 (text 64.7) | **−6.7** | 15.6 | **−2.7** | runs under the + |
| | 430 | 127.3 | 66.8 | 4.6 | 16.3 | 8.6 | fits |
| Zipo {count} (before) | 360 | 104 | 41.8 | 10.2 | 15.1 | 14.2 | fits |
| Ni {count} tu (fallback) | 360 | 104 | 42.3 | 9.7 | 15.1 | 13.7 | fits |

The other widths for these wordings, and the rejected *Zimebaki {count} tu*, *Zipo {count} tu* (fails at 360 for two-digit counts), *Baki {count}* and English *{count} left*, are in [`results.json`](results.json). At 360, 375 and 390 the widest *Zimebaki* tag is capped by the tag's `max-width`, so its text overflows the pill.

With the change applied (`--live`), the three real low-stock cards in the local data show *3 tu*, *4 tu* and *6 tu* at all four widths. React renders them, and none differs from `sw.ts`.

## Pictures

Each picture shows three in-stock cards with the tag set to the wording's widest count.

| | 360 | 375 | 390 | 430 |
|---|---|---|---|---|
| **{count} tu** | [360](row-n-tu-360.png) | [375](row-n-tu-375.png) | [390](row-n-tu-390.png) | [430](row-n-tu-430.png) |
| Zimebaki {count} | [360](row-zimebaki-n-360.png) | [375](row-zimebaki-n-375.png) | [390](row-zimebaki-n-390.png) | [430](row-zimebaki-n-430.png) |
| Zipo {count} (before) | [360](row-zipo-n-360.png) | [375](row-zipo-n-375.png) | [390](row-zipo-n-390.png) | [430](row-zipo-n-430.png) |
| Ni {count} tu | [360](row-ni-n-tu-360.png) | [375](row-ni-n-tu-375.png) | [390](row-ni-n-tu-390.png) | [430](row-ni-n-tu-430.png) |

![{count} tu at 360px](row-n-tu-360.png) ![Zimebaki {count} at 390px](row-zimebaki-n-390.png)

## Scope

Local Chromium phone emulation only, with no physical device. The cart existed only in the test browser. Nothing was written to the database, and nothing was pushed or deployed. SW-REVIEW's redesign section now records the change for the native reviewer as row `product.leftShort`, marked Applied.
