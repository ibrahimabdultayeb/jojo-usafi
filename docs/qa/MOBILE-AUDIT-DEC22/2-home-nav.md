# Jojo Usafi on phones | Home and navigation
22 December 2026 · Local production build `a57e32ce` · Audit only

## Five priorities for shoppers
Fieldwork in progress.

## Page length and distance to the first price

The first price belongs to the list under the hero bottles. The first **+** is much further down, after Shop By Need. The table uses English / Kiswahili throughout. Full page height includes the first screen. Scroll distances start at zero after choosing a language, with the announcement visible. One screen means one viewport height.

| Phone | Page (px) | Page (screens) | Scroll to first full price (screens) | Extra scroll while pinned (px) |
|---|---:|---:|---:|---:|
| 320×568 | 5839 / 5978 | 10.28 / 10.52 | 0.48 / 0.48 | 1250 |
| 360×560 | 5666 / 5892 | 10.12 / 10.52 | 0.47 / 0.47 | 1232 |
| 360×640 | 5923 / 6150 | 9.25 / 9.61 | 0.29 / 0.29 | 1408 |
| 360×800 | 6522 / 6748 | 8.15 / 8.44 | 0.14 / 0.14 | 1760 |
| 375×667 | 6011 / 6177 | 9.01 / 9.26 | 0.22 / 0.22 | 1467 |
| 390×664 | 6026 / 6146 | 9.08 / 9.26 | 0.23 / 0.20 | 1461 |
| 390×844 | 6694 / 6813 | 7.93 / 8.07 | 0.08 / 0.07 | 1857 |
| 412×915 | 6919 / 7082 | 7.56 / 7.74 | 0.06 / 0.06 | 2013 |
| 430×932 | 6991 / 7119 | 7.50 / 7.64 | 0.06 / 0.06 | 2050 |

The first-price estimate uses the bottom of the first price line and allows at least 57 px for the dock to hide on a continuous downward scroll. Compare [first screen](2-home-nav/top.png), [price list](2-home-nav/prices.png) and [shelf after adding two products](2-home-nav/added.png). All three are 320×568 EN.

## Repeated findings and screenshots

S means a local adjustment, M means a component or interaction change, and L means coordinated changes across components. Paths below start at `src/`.

### H1 · The first Add button is several screens past the first price
**High · usability · M** | Home, both languages, all nine sizes, normal motion.

Scroll through the hero list, brands and all five needs until the first shelf price. Each hero row opens a product page. There is no Add control there. Shop By Need then occupies nearly a screen and stays put for **another 2.2 screens**. On 360×640 that alone costs 1,408 px. Shoppers should be able to buy the product beside its first price.

Keep the approved blue scene. Reuse the shelf quantity control in each priced row and let shoppers move past the needs in a normal scroll. See `components/home/Showroom.tsx`, `components/home/need-carousel.css` and `components/home/FeaturedShelf.tsx`.

[Hero prices](2-home-nav/prices.png) · [Pinned section](2-home-nav/needs.png) · [First two quantities](2-home-nav/added.png)

## Speed on a simulated 4G connection

## What I checked and what remains untested
