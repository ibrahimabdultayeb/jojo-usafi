# CONTENT-01 — Questions for the Owner (one bundle)

Two lists. **Part 1** can be fixed now without anyone deciding anything — the screen simply
says or does something untrue. **Part 2** is the only set of genuine merchandising choices. The
Part 1 fixes do not depend on the Part 2 answers and do not pre-empt them.

## Part 1 — Unambiguous dead or misleading controls (fix without a decision)

| # | Where | Problem | Fix |
| --- | --- | --- | --- |
| D1 | Website → "Best sellers" | Turning it off changes nothing on the homepage (the hidden Featured setting keeps the shelf on). No Best sellers row exists. | Remove the switch from the screen; keep the database column. |
| D2 | Website → "Category product rows" | Controls nothing; no such section exists. | Remove the switch; keep the column. |
| D3 | *(missing switch)* | The "Featured products" shelf and the Surfex video are controlled by a setting no one can reach. | Add one switch for them, stating that both go together and the products are hand-picked. |
| D4 | Website → "Delivery area banner — The green delivery band" | Describes a band that no longer exists. It actually controls the dark-blue closing band "One order. Whole house sorted." | Rename and re-describe. |
| D5 | Website → "How ordering works — The three-step dark band" | Five steps, light background. | Correct the hint. |
| D6 | Website → "Why shop with us — The three promises band" | Also hides the "How it looks — Three moments from an order" band. | Say so in the hint. |
| D7 | Website → "Shop by category", "Brands we stock — The brand tiles", "Show the promotion band" | Customers see "Shop by need" and a moving logo strip. The promotion band stays invisible while both boxes are empty, but the hint says customers see it. | Correct labels and hints. |
| D8 | Product editor → "Featured — Highlighted on the homepage." and "Best seller — Shown in the Best sellers row." | Neither is true. The flags add a card label; Best seller also sorts first in the shop. | Correct the hints. |
| D9 | Shop sort "Featured first" (EN) | It actually puts **Best sellers** first. Kiswahili "Maarufu kwanza" is already accurate. | EN → "Best sellers first". |

Exact wording for each is in [implementation-brief.md](./implementation-brief.md).

## Part 2 — Decisions only the Owner can make

Please answer these four together. Nothing below has been assumed. Until you answer, the
homepage looks exactly as it does today.

**Q1. What should the homepage product shelf ("Featured products — A curated shelf.") show?**
Today it shows six products picked when the homepage was designed (Multix 5LT, Ozone 1.5LT, Softi
500ML, Chap Chap 750ML, Quack 750ML, Tashu 1.5LT), each with its own approved cut-out photo. The
Featured and Best seller switches on products do not change it.

- **A — Keep the six hand-picked products** (current design). Only a developer can change them.
  The Part 1 wording already makes this honest. *No further work.*
- **B — Show products you mark "Featured"** in the product editor or the Sheet. Today **no**
  product is marked, so the shelf would disappear until you mark some. Also tell us: the
  maximum number, and whether two sizes of the same product may both appear.
- **C — Show products marked "Best seller"** (19 are marked today), using the rule already in the
  code: at most 8, one size per product, in catalogue order. The heading would change to "Best
  sellers / Zinazouzwa zaidi" (both already exist in the dictionaries).

**Q2. (Only if B or C.) Products without a cut-out photo.** The shelf uses special cut-out
pictures made for the six designed products. Other products only have their white-background
catalogue photo. Should the shelf show the catalogue photo for those, or only show products that
have an approved cut-out? This affects how the approved design looks, so the Design owner should
review it.

**Q3. Do you want a "one product row per category" section on the homepage?** A switch for it
existed, but the section was never built or designed. If yes, it is a new design task. If no,
the switch stays removed (D2).

**Q4. "Best seller" is a claim customers read** — on product labels ("Best Seller") and in the
shop's default order. Today it is a box staff tick, not a figure taken from sales. Are the 19
products currently marked (SKU families EP01, EP04, EP05, EP10 and EP16 — full SKU list in
[runtime-evidence.md](./runtime-evidence.md)) the ones you are happy to call best
sellers, and should the label keep that wording?

### Lower-priority, can wait

- Should the Surfex video have its own switch, separate from the shelf? Today they share one
  setting. A separate switch needs a small database change, so it is not part of the minimal fix.
