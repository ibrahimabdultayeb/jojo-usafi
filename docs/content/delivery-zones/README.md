# Delivery zones proposal (Kariakoo)

This answers admin audit item 6: more delivery areas, with the price to reach each from Kariakoo. **Everything here is an estimate for you to review.** Nothing has been loaded anywhere.

## How this was done (and what it is not)

- I had **no web search available**, so this is **not based on checked price lists or news articles**. Distances, travel times and prices come from general knowledge of Dar es Salaam's geography and typical delivery costs. The `sources` column says "estimate" for every row; there are no citations to give.
- Distances are rough road kilometres from Kariakoo, not measured. Minutes are typical daytime by motorcycle (boda boda); rush hour can double them.
- **Before you activate any zone**, please check a few real prices: ask your riders or your delivery partner for a quote to 4 or 5 areas (for example Masaki, Tabata, Mbagala, Kimara, Mbezi Beach), or look at the Bolt / Uber / Yango delivery rate cards in the apps. Then adjust the bands below.

## What is in the CSV

`zones-proposal.csv` lists **50 areas** across Ilala, Kinondoni, Ubungo, Temeke and Kigamboni, with district, approximate km and minutes, the band, a proposed fee and notes. The four current placeholders (Kariakoo, Upanga, Masaki, Mikocheni) are included.

## Recommended fee bands

| Band | Distance from Kariakoo | Fee (TZS) | Areas |
| --- | --- | --- | --- |
| A | 0 to 3 km | 3,000 | 7 |
| B | 3 to 7 km | 4,000 | 10 |
| C | 7 to 12 km | 6,000 | 17 |
| D | 12 to 20 km | 8,000 | 10 |
| E | 20 to 30 km | 11,000 | 5 |
| F | over 30 km | quote by hand (about 15,000 or more) | none yet |

Fees are rounded to the nearest 500. They are meant to cover a boda boda or bajaji ride plus a small allowance for waiting and handling; they are not meant to make money. If the real rider cost is lower, lower the fee.

## Heavy items (5L jerrycans)

A rider can carry about two 5L jerrycans (about 10 kg) safely along with other items. My suggestion, to be confirmed with your riders:

- Up to 10 litres in an order (two 5L): no extra charge.
- Above that: add about 1,000 TZS for each extra 5L, and send a bajaji or car for 20L drums (add about 3,000 TZS). This is a suggestion; the current checkout may not support a heavy-item charge yet.

## Where to start

1. **Start with bands A to C (34 areas, up to 12 km).** These are close, quick and easy to check.
2. **Add band D once you have quotes**, mainly Mbezi Beach, Kimara, Mbagala and Kawe.
3. **Leave band E and anything beyond 30 km** (for example Kibaha, Kimbiji) for orders confirmed by phone, with a hand-quoted fee.

## Things I am unsure about

- **Kigamboni** is across the water. Going by the bridge is longer; the ferry is shorter but has waiting time. Check what your riders actually do.
- **Ward and district boundaries** (for example Sinza and Manzese are now in Ubungo; Kigamboni became its own district) may be wrong in places. Please check the district before showing it to customers.
- Prices change with fuel costs and traffic. Review the fees every few months.

## Loading the zones

When the Lead loads these, they will be loaded **inactive**. You then review each zone, adjust the fee if needed and switch it on yourself. Customers cannot choose an inactive zone. Nothing here has been loaded yet.
