# Mobile checkout, part 2

**30 local submissions, 30 distinct orders, zero duplicates.** Each receipt matched its database order number, including after refresh. [See the counts for every submission](order-counts.csv).

## What changed

- **Receipt (S13)** — Focus still moves to the heading. The automatic blue outline and repeated label are gone. Step headings do not take automatic focus. Interactive fields keep their focus rings.
- **Connection loss (S8)** — One message shows the total and **Try Again**. Reconnecting checks only an order the shopper submitted, using its saved details and original key. A draft cannot trigger this. The receipt waits for server confirmation.
- **Delivery (S25)** — A failed check appears under Delivery Area. Try Again checks prices and delivery only. Reconnecting restores Continue once the check passes. The area and address stay filled.
- **Rotation (T8)** — The active step or field and its label stay below the header. Scrolling by hand cancels repositioning.

## Screenshots

| Scenario | Before | After |
| --- | --- | --- |
| Receipt | [Part 1](before-receipt.jpg) | [English](after-receipt.jpg) · [Kiswahili](receipt-sw.jpg) |
| Lost connection | [Two messages](before-recovery.jpg) | [English](offline-en.jpg) · [Kiswahili](offline-sw.jpg) |
| Slow reply | | [Waiting](waiting-en.jpg) · [Kiswahili](waiting-sw.jpg) · [Timeout](timeout.jpg) |
| Delivery check | [Continue](before-quote.jpg) | [English](quote-en.jpg) · [Kiswahili](quote-sw.jpg) · [Reconnected](quote-restored.jpg) |
| Tablet rotation | [Payment out of view](before-rotate.jpg) | [Address](address-wide.jpg) · [Payment](payment-wide.jpg) · [Back to portrait](payment-return.jpg) |

## Local verification

Chromium touch emulation in English and Kiswahili covered 360×640, 390×844, 768×1024, 1024×768 and 1440×900. Supabase was at `127.0.0.1:54321`. The production server on port 3404 is stopped.

| Interruption | Cases | Orders per submission while waiting | After recovery and refresh |
| --- | ---: | ---: | ---: |
| Offline before sending | 10 | 0 | 1 |
| Reply lost after saving | 10 | 1 | 1 |
| Slow reply | 10 | 1 | 1 |

Each group included staying on the page, Back and refresh, varied across sizes. One reply exceeded 20 seconds before a manual retry. The 30 test orders remain local. After the final wording and rotation adjustments and the shared branch merge, all 14 browser tests passed, including blocked requests through Back and reload. I recounted all 30 orders.

Build, typecheck, 1,739 unit tests and 2,529 translation keys passed. ESLint reported 13 existing warnings and no errors.

**Limits** — Offline navigation tests allowed the local page to load while blocking order requests. A fully offline cold start, physical tablets and spoken screen reader output were not tested.

## New Kiswahili for native review

- Hakuna muunganisho wa intaneti
- Huenda agizo lako halijatumwa. Tutakagua mara tu utakapounganishwa tena na intaneti.
- Tunakagua agizo lako
- Hatukuweza kukagua bei na gharama ya usafirishaji. Jaribu tena.
- Huduma ya usafirishaji haipatikani katika eneo hili. Chagua eneo lingine au ujaribu tena.
