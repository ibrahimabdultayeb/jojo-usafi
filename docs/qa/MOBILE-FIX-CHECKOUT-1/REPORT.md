# Mobile checkout · Group 1

**One double-tap created one order.** At 390×844, two taps 70 ms apart sent one placement request. The local order count rose from 277 to 278. [Order JU-000016](order-confirmed.jpg) matched one row and still matched one after all receipt refreshes. The test order remains local.

## Before and after · 360×640

| Finding | Before | After |
| --- | --- | --- |
| S1, S7 · Wrong phone | [Recovery warning at Payment](before-errors.jpg) | [The first wrong field gets focus and a linked message](after-errors.jpg) |
| S4, T7 · Delivery Area | [38 px box with a selectable prompt](before-area.jpg) | [56 px box, 48 px rows, 16 px text](after-area.jpg) |
| S2 · Reload Delivery | [Details lost](before-reload.jpg) | [Same step and typed details](after-reload.jpg) |
| S3 · Refresh receipt | [Empty cart](before-receipt.png) | [Order number and callback phone](after-receipt.jpg) |
| S14 · Track This Order | [Phone requested again](before-track.png) | [Status returned automatically](after-track.jpg) |

The last two “before” images come from the original S3 and S14 audit. The other comparisons use this run. See also [small screen](small-sw.jpg), [landscape](sideways.jpg), [desktop](desktop.jpg), [Kiswahili error](phone-sw.jpg), [receipt and summary](receipt-sw.jpg) and [tracking](track-sw.jpg).

## Verification

- Tested English and Kiswahili at 320×568, 360×640, 390×844, 768×1024, 844×390 and 1440×900. Checked Back, Forward, reload, language switching and keyboard entry. Desktop kept its single form. A frozen-tab reload passed in Chromium. Physical Android and iOS devices were unavailable.
- Drafts clear on success. Receipts and tracking details stay in the tab. The existing opt-in remains separate. Tracking sent the phone only in the request body. A blocked placement retained its original recovery key.
- Placement ran on `0aecb844`. After the language and landscape adjustments in `e2368e5b`, I reused the saved receipt for the 12 refresh checks. No repeat order was sent.
- Production build, typecheck, 2,522 translation keys, 1,710 unit tests and eight browser tests passed, including T4/T5. ESLint reported 13 warnings outside the changes and no errors. [Browser tests](checkout.test.mjs)
- Supabase stayed at `127.0.0.1:54321`. Port 3404 is stopped. No live visits, push, deployment or migration.

## Kiswahili for native review

| Use | New wording |
| --- | --- |
| Name | Andika jina lako kwa kutumia herufi 2 hadi 120. |
| Phone required | Weka namba ya simu ambayo msafirishaji anaweza kukupigia. |
| Phone digits | Tumia tarakimu kuandika namba ya simu, kwa mfano 0712 884 210. |
| Email | Weka anwani sahihi ya barua pepe au acha nafasi hii wazi. |
| Area | Chagua eneo la kufikishiwa bidhaa. |
| Address | Andika maelekezo ya kufika kwa kutumia herufi 4 hadi 400. |
| Delivery notes | Fupisha maelekezo ya usafirishaji yasizidi herufi 400 pamoja na muda. |
| Receipt | Asante, {name}. Tutakupigia simu kwenye namba {phone} ili kuthibitisha agizo lako. |
| Saved lookup | Imehifadhiwa kwenye kichupo hiki tu. |
