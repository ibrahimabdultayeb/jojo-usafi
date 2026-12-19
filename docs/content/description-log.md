# Product description review log

One row each time a description is written or changed, in either language. This log is how we know that every text on the website was written by a person and checked against the [description guide](description-guide.md).

**How to fill it in**

- **One row per SKU, per language, per version.** Add new rows at the bottom, and never edit or delete old ones. A correction is a new row.
- **locale:** `en` or `sw`.
- **written by / checked by:** initials and role only (for example "A.B., Manager"), never full names. The checker must be a different person from the writer. For `sw`, the checker is the fluent Kiswahili speaker.
- **checklist pass:** `Y` only if every point in the guide passes. If it's `N`, the text does **not** go into the Sheet, and the notes say which rule failed.
- **When the English changes:** add a new `en` row, then a new `sw` row once the Kiswahili has been re-checked, or note "SW removed" if it was taken down.
- Can't edit this file? Send the same details to Content, who will add the row.

| SKU | locale | date written | written by | checked by | checklist pass Y/N | notes |
| --- | --- | --- | --- | --- | --- | --- |
| **EXAMPLE — not a real entry:** XX00-A00 | en | 2026-01-01 | X.Y., Manager (EXAMPLE) | Z.W., Owner (EXAMPLE) | Y | EXAMPLE: same text used for every pack size; facts taken from the pack label |
| EP10-A02 | en | Unknown (already in the Product Master) | Unknown (Product Master import) | Content team (CONTENT-04, CONTENT-09) | N | The existing 651-character text. Fails item 4 (germ, skin, wellbeing and sleep claims), items 1 and 8, and item 9 (too long). **Must not go live.** Replaced by the rewrite below once the Owner approves. See `docs/qa/CONTENT-09/descriptions.md` §2 |
| EP02-A02 | en | 2026-12-09 | Content team (AI-assisted, at Owner's request) | Owner (pending approval) | Y | CONTENT-09 pilot. Same text as EP02-A06. Item 2 replaced by Owner decision Q2 (team draft plus Owner approval). Item 9: 71 characters, short on purpose (no more facts in the data) |
| EP02-A02 | sw | 2026-12-09 | Content team (AI-assisted, at Owner's request) | Owner (pending approval) | Y | CONTENT-09 pilot. Same facts as EN. Team-reviewed Kiswahili (CONTENT-08 decision), not a native sign-off. 71 characters |
| EP02-A06 | en | 2026-12-09 | Content team (AI-assisted, at Owner's request) | Owner (pending approval) | Y | CONTENT-09 pilot. Same text as EP02-A02 (no pack size in the text). Item 9: 71 characters, short on purpose |
| EP02-A06 | sw | 2026-12-09 | Content team (AI-assisted, at Owner's request) | Owner (pending approval) | Y | CONTENT-09 pilot. Same facts as EN. Team-reviewed Kiswahili. 71 characters |
| EP10-A02 | en | 2026-12-09 | Content team (AI-assisted, at Owner's request) | Owner (pending approval) | Y | CONTENT-09 rewrite (Owner Q4). All 11 claims removed and listed in `docs/qa/CONTENT-09/descriptions.md` §2. Keeps only "shower gel", "Bubblegum fragrance", "everyday washing" and "lathers" from the Master. 97 characters |
| EP10-A02 | sw | 2026-12-09 | Content team (AI-assisted, at Owner's request) | Owner (pending approval) | Y | CONTENT-09 rewrite. Same facts as EN. Team-reviewed Kiswahili. 109 characters. Waits for Backend's DESCRIPTION SW support |
| All 95 public SKUs (see `descriptions-final.csv`) | en + sw | 2026-12-14 | Content team (AI-assisted, Owner-delegated) | checked by: Content team (Owner delegated approval 14 Dec 2026) | Y | CONTENT-10 final texts. Source: one label photo per product family viewed, plus catalogue name, brand and pack. Pack size is included by Owner instruction (the guide's "no pack size" rule is waived for this file). Germ, antibacterial, skin, moisturising and safety wording on labels (Flax, Quack, Win, Oxy, Softi, Surfex, Satixa, Zaptic, Lumira) deliberately left out. Team-reviewed Kiswahili, not a native sign-off |
| EP10-A02 | en | 2026-12-14 | Content team | checked by: Content team (Owner delegated approval 14 Dec 2026) | Y | CONTENT-10: the CONTENT-09 rewrite replaces the 651-character text in the committed catalogue row (catalogue.json). The bad text is no longer in the catalogue data |
| All 95 public SKUs (see `descriptions-final.csv`) | en + sw | 2026-12-19 | Content team (AI-assisted, Owner-delegated) | Owner (pending approval) | Y | CONTENT-12: label claims included per Owner decision 19 Dec 2026; claims quoted from each product's own label (every label image opened; one headline claim per description, quoted as printed, never carried between products). Replaces the CONTENT-10 "claims left out" note for these 95 rows. Team-reviewed Kiswahili, not a native sign-off. Guide item 4 (claims) is overridden by the Owner decision for printed label claims only |
