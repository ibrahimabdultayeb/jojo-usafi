# Kiswahili low-stock tag on the small product card · 23 December 2026

**Result.** The compact FamilyCard's Kiswahili low-stock tag now says ***{count} tu*** ("only N"), for example *3 tu*. It replaces *Zipo {count}*. The suggested *Zimebaki {count}* does not fit, so it was not used. *{count} tu* fits on the redesigned card for every count 1–19, at 360, 375, 390 and 430px with three cards per row, on all 48 products. The tag stays in the photo's free top-left corner, on one line, clear of the bottle.

Only `product.leftShort` changed. After the setup merge it is in `src/lib/i18n/dictionaries/storefront-sw.ts`. The card's layout, the English and the admin's own stock wording (*Zipo {count}*, `admin.amend.available`) are unchanged.

## Why *{count} tu*

- It still says "only N left". *Tu* means "only". The product page's full note *Zimebaki {count} tu* (`product.onlyLeft`) ends with the same word, so the card reads as a short form of it. Short shop notes use this pattern, for example *siku 3 tu*.
- It is the shortest wording that keeps the warning. The old *Zipo {count}* means only "N are here".
- It has no verb prefix that must agree with the number. *Zimebaki 1* and *Zipo 1* should be *Imebaki 1* and *Ipo 1*, and low stock can mean 1.
- *Ni {count} tu* also fits and is offered to the native reviewer. *Baki {count}* fit the previous card but is not natural on its own.

## The redesigned card (current)

Setup `3e8c87bd` was merged into this branch. The photo is clear, size and price share one row, and the quantity bar is full width underneath. On phones the tag sits in its own column in the photo's top-left corner (10px type, at most `max(46px, 42%)` wide). The pack is fitted into the space beside it.

[`fit.mjs`](fit.mjs) uses `/dev/family-card?lang=sw&stock=1` on the local dev server, port 3407, with the local database. It puts every wording and count on every one of the 48 compact cards, covering every pack shape, with the quantity bar closed and open. Each tag must:

- stay on one line, with its text inside its own pill;
- stay inside the photo's corner, above the name and the quantity bar;
- not touch the bottle (the measured pack outline in `card-frames.json`, including the cap);
- leave the bottle whole (not cropped). The check also reports how much the tag column narrows each pack compared with no tag.

| Wording | Widest tag | Clear of the bottle (360 → 430) | Bottle narrowed | Result |
|---|---:|---:|---:|---|
| **{count} tu** (applied) | 29px | 17.9 → 29.6px | 0% | fits at every width, bar closed and open |
| Ni {count} tu (fallback) | 40.7px | 12.1 → 23.7px | 0% | fits |
| Zipo {count} (before) | 39.9px | 12.5 → 24.1px | 0% | fits, but loses the warning |
| Imeisha (sold out, same corner) | 43.2px | 10.8 → 22.5px | 0% | the card's own longest stock tag |
| Zimebaki {count} (suggested) | 46–53.5px | 9.4 → 17.4px | 0% | **wraps onto two lines at every width** |

On these phones the photo is 59px tall, so packs are fitted by height and no tag narrows them. The card widths are 104, 109, 114 and 127px. Per-width numbers are in [`results.json`](results.json). With the change applied (`--live`), the three real low-stock cards in the local data render *3 tu*, *4 tu* and *6 tu* at every width.

| Width | 360 | 375 | 390 | 430 |
|---|---|---|---|---|
| **{count} tu**, widest count | [360](new-card-n-tu-360.png) | [375](new-card-n-tu-375.png) | [390](new-card-n-tu-390.png) | [430](new-card-n-tu-430.png) |

![10 tu on the redesigned card at 360px](new-card-n-tu-360.png)

## The previous card (first check, kept for the record)

The first check ran before the redesign merged. That card's tag sat beside the + button in the photo's bottom corner. At 360–390px, *Zimebaki {count}* spilled out of its pill and up to 9px over the blue + button. *{count} tu* had 22px to spare. That script, its results and its 16 pictures are in [`previous-card/`](previous-card/).

## Scope

This used Chromium phone emulation on a local machine, with no physical device. The cart existed only in the test browser. Nothing was written to the database, pushed or deployed. SW-REVIEW's redesign section lists the change for the native reviewer under `product.leftShort`, marked Applied. The non-technical reviewer pack ([`docs/content/SW-REVIEW-SHOPPER.md`](../../content/SW-REVIEW-SHOPPER.md)) asks it as question 1.
