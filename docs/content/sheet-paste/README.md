# Add approved descriptions to Google Sheets

## Check the columns and SKUs

1. Open the catalogue in Google Sheets. Make a backup copy first. Return to the original, clear filters and unhide rows. Keep the product order fixed while you work.
2. Find **SKU** and **DESCRIPTION** (English). If either is missing, stop and check the tab. If **DESCRIPTION SW** (Kiswahili) is missing, insert a new column immediately to the right of DESCRIPTION and give it that exact heading. Keep any existing DESCRIPTION SW column.
3. Choose **File > Import > Upload**, select `descriptions-by-sku.tsv` and choose **Insert new sheet(s)** with **Tab** as the separator. Rename the new tab **Approved**. Check that A is SKU, B is DESCRIPTION and C is DESCRIPTION SW. Rows 2 through 202 contain 201 products in the saved catalogue order. The live order may differ.
4. Copy the live SKU cells from first to last product, including any gaps, and paste **values only** into Approved starting at D2. In E2 enter `=EXACT(A2,D2)` and fill down to E202 by dragging the little square at the corner of the cell. Only use the direct paste if there are exactly 201 products and every result is TRUE.

**Protect existing text.** Only 95 products have approved descriptions. The other 106 rows have two blank cells. A blank English edit can clear published text. If a blank would replace any existing text, use the lookup below and copy only the filled pairs. Review any other differences before replacing them.

## Paste by row or look up by SKU

**Same order and safe blanks** — Copy **B2:C202** from Approved. Click the first product cell under DESCRIPTION in the catalogue and choose **Edit > Paste special > Values only**. If the two columns are not side by side in English then Kiswahili order, paste B and C separately under their matching headings. Never paste the headers or SKUs.

**Different order or existing text to protect** — Work in the Approved tab. Column D already holds the live SKUs in live order.

1. In F2 enter `=XLOOKUP(D2,$A$2:$A$202,$B$2:$B$202,"CHECK",0)`
2. In G2 enter `=XLOOKUP(D2,$A$2:$A$202,$C$2:$C$202,"CHECK",0)`
3. Fill both down to the end of D. If a SKU is missing, repeated or shows CHECK, pause and reconcile the list before continuing. Never paste CHECK, errors or zeros.
4. For each filled pair, find the same SKU in the catalogue and paste F and G as **values only** into DESCRIPTION and DESCRIPTION SW respectively. Skip blank pairs. Check all 95 pairs against Approved by SKU.

## Preview the sync and resolve conflicts

Open **Admin > Catalogue sync** and choose **Dry run** first. If the approved text is already in the database and nothing else changed, expect **no conflicts** and **95 products unchanged** for these descriptions. The overall unchanged count can include other products.

If conflicts or unexpected changes appear, **do not apply**. Check each flagged SKU against Approved and the backup. Check for shifted rows or a newer edit. Correct any paste mistakes. For a genuine conflict, review both versions in admin and keep the approved version once confirmed. Check Kiswahili even without conflicts because a different nonblank Sheet value can replace it automatically. Repeat the dry run and apply only when all proposed changes are intended.
