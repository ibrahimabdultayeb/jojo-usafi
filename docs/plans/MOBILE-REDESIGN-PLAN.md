# Mobile shop: what's wrong and what to fix first

*22 December 2026. Combines four audits of the customer website on phones and tablets.*

The audits logged 76 findings, and some describe the same problem from different angles. Two are already fixed: Place Order opening the wrong page (T4) and the conflicting checkout buttons (T5).

Tested on simulated phones and tablets in English and Kiswahili, using a local copy. No real iPhone or Android phone was used.

## Group 1: Checkout and lost orders (fix first, no design choices needed)

| # | Problem | Fix | Audit IDs |
|---|---|---|---|
| 1 | A wrong phone number is only caught at Place Order, with a message that doesn't say what's wrong. | Check it on the first step and show the message under the field. | S1, S7 |
| 2 | Back or a refresh during checkout wipes everything typed. | Keep the details, and make Back go to the previous step. | S2 |
| 3 | Refreshing Order Received loses the order number and shows an empty cart. | Keep the receipt, and let Track Order remember the order. | S3, S14 |
| 4 | The delivery area list is small and easy to mis-tap. | Match it to the other fields. | S4, T7 |
| 5 | Losing the connection shows a broken page or confusing messages. | One clear message and a Try Again button. | S6, S8, S25 |

## Group 2: Losing your place

| # | Problem | Fix | Audit IDs |
|---|---|---|---|
| 6 | Back changes the page behind an open menu, search or cart. | Back closes the panel first. | H2 |
| 7 | Switching language jumps to the top of the page. | Stay at the same product or section. | H3 |
| 8 | Turning the phone or tablet loses the product, filter or step. | Keep the same item in view and keep unfinished choices. | H4, T1, T2, T8, T13 |
| 9 | Back after filtering returns to the top of the shop. | Return to the same spot. | S12 |

## Group 3: The redesign (mockup first)

| # | Problem | Direction | Audit IDs |
|---|---|---|---|
| 10 | The first product card is almost five screens down Home. | Short hero, picture categories, products, then a swipeable Shop By Need. | D1, D19, H1, H6-H9, H13 |
| 11 | Too many bars and repeated buttons. | Bottom bar plus a slim header with logo and search. | D2, D18, H14, T6, T9, S18 |
| 12 | Products look small on their cards, and one product appears once per size. | Bigger photos, one card per product, far fewer badges. | D3, D4, S9, S10, S11, S19, T12 |
| 13 | The product page has a small photo and repeats the price. | Large swipeable photo, price once, sizes, one Add button. | D12, S15, S16, T10, T11 |
| 14 | Buttons, text sizes and colours change from page to page. | One button style, a small set of text sizes, lighter backgrounds. | D6, D8, D9, D17, H12, S17 |
| 15 | Tablets show stretched phone pages. | Three product columns and proper tablet layouts. | D5, T3, T14, T15 |
| 16 | Menu, search and the smaller pages feel plain or cluttered. | Picture categories, simpler pages, fewer boxes. | D10, D11, D13-D15, S13, S20-S22, S24 |

## Group 4: Speed

| # | Problem | Fix | Audit IDs |
|---|---|---|---|
| 17 | On a simulated slow phone connection, Shop text takes about 8 seconds and the Add buttons about 12. | Send only the products being shown. | S5 |
| 18 | The main Home bottle loads in pieces. | Use a properly sized image. | H15 |
| 19 | Menu, search and cart take about 0.4 seconds to respond. | Show an instant response and cut the work on opening. | H16 |

## Decisions for the owner

| Question | Recommendation |
|---|---|
| Shop By Need on phones | Swipeable row; laptop version unchanged |
| Product sizes | One card per product, with sizes inside |
| Main button colour | Bright Jojo blue |
| Language switch on phones | In the menu only |

## Order of work

1. Groups 1 and 2 can start straight away.
2. A phone and tablet mockup for Group 3 at the same time. Nothing is built until the owner approves it.
3. Group 4 alongside the approved redesign, except the Home bottle image, which can be fixed now.
4. Check on a real iPhone and a real Android phone before calling it finished.

## Full reports

- [Design review](../qa/MOBILE-AUDIT-DEC22/1-design.md) (D)
- [Home and menus](../qa/MOBILE-AUDIT-DEC22/2-home-nav.md) (H)
- [Shop to checkout](../qa/MOBILE-AUDIT-DEC22/3-shop-checkout.md) (S)
- [Tablets, foldables and sideways phones](../qa/MOBILE-AUDIT-DEC22/4-tablets.md) (T)

Smaller items not listed above stay in these reports: D7, D16, H5, H10, H11, H17 and S23.
