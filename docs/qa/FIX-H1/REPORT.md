# H1 | Retrying a stock receipt counts it once

**Fixed and verified locally.** A delivery of three units took stock from **152 to 155**. After the browser lost the confirmation and the manager pressed **Retry**, stock stayed at **155**. Activity Log showed **one receipt of +3**. The [original audit](../ADMIN-FUNCTIONAL-AUDIT/REPORT.md) ended at 158.

## What staff will see

If the answer gets lost, the form warns that the delivery may already have been recorded. The quantity and note stay visible and locked. Choose **Retry** or **Jaribu tena** to check the same delivery safely. If the first save went through, the store returns its original confirmation. If it never went through, Retry can record it once.

After success the form clears. A new delivery can have the same quantity and note. **If you cancel, reload or leave the page before confirmation, check Activity Log before entering the delivery again.** The retry protection belongs to the open form. A new form has a new key.

## Lost reply and retry

I signed in as a manager in Chromium, opened the product, chose Receive stock and entered 3. I let the server finish, checked the database directly, then replaced the successful reply with an error in the browser. I pressed Retry on that form, checked the saved movements and reloaded.

| Local test | After first save | After Retry and reload | Evidence |
| --- | ---: | ---: | --- |
| English, 1440 x 980, EP01-A06 | 155 | 155, one receipt | [Warning and Retry](uncertain-en.jpg) / [Reloaded product](reloaded-en.jpg) |
| Kiswahili, 390 x 844, EP01-B06 | 155 | 155, one receipt | [Warning and Jaribu tena](uncertain-sw.jpg) / [Reloaded product](reloaded-sw.jpg) |

[Activity Log for the English test](activity.jpg) shows one +3 receipt. The separate stock count set the starting balance to 152. The English warning screenshot shows the last confirmed balance while the browser is waiting for an answer.

In both languages the browser sent the same key on Retry. I reopened the cleared form, entered identical details and checked that it sent a fresh key. I stopped that extra request before it reached the server, then cancelled. Neither run had a page exception or horizontal overflow.

## Checks and limits

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npx eslint src` | Passed with zero errors. Three warnings remain in unchanged files, QuickAdvance, PdpAddBar and PhotoZoom. |
| `npm test` | 1,135 passed in 120 files |
| `npm run i18n:check` | Passed, 1,738 keys in sync |
| Local database suite | 354 passed, including both new receipt tests. The suite skipped three real Google Sheets checks and one deferred checkout change. |
| `npm run build` | Passed |

I used a disposable local Supabase project for this work. I ran `npm --prefix tmp/h1check run test:db:local` with temporary copies of the local runner and configuration pointing to this project's paths, ports, containers and network. The tests and migrations ran unchanged. This kept the tests separate from other workers' data. I stopped the app and removed the disposable database, its test data and the temporary runner. Production was untouched. Nothing was pushed or deployed.

The [form test](../../../src/components/admin/products/receiptAttempt.test.ts) checks repeated lost replies and a fresh key after reset. The [database tests](../../../tests/db/24-stock-receipt.test.ts) submitted the same receipt twice at the same time. Both calls succeeded with the same balance and only one movement. A fresh key with identical details counted a second delivery. Replaying the first key still returned its original balance. A rejected save left its key available for retry. Changing the quantity, switching the person making the request or lacking permission could not reuse a receipt.

## Applying and undoing the database change

**For the Lead.** Apply [20261221100100_stock_receipt_attempts.sql](../../../supabase/migrations/20261221100100_stock_receipt_attempts.sql) through the normal migration process before releasing the updated editor. The change was tested locally only. No existing migrations, stock balances or historical receipts need rewriting.

The editor sends a random key through `addStockAction`. A new four-argument version of `jojo_add_stock` saves that unique key, the staff member, receipt details and original result in a private table. The stock change and key save succeed or fail together. Only the first request calls the existing stock function, so Activity Log gets one movement. The table retains one entry per successful keyed delivery. Older callers can still use two or three arguments and receive no automatic retry protection.

**To undo**, first restore the previous app and let outstanding requests finish. The database addition can stay in place to preserve retry history. The older app loses this protection. If full removal is needed, archive the private table first. The Lead can use this as a new rollback migration once no keyed callers remain.

```sql
begin;
drop function public.jojo_add_stock(uuid, integer, text, uuid);
drop table jojo_private.stock_receipt_attempts;
notify pgrst, 'reload schema';
commit;
```

This deletes saved retry keys and confirmations. It leaves the original stock function, balances and Activity Log entries in place. I rehearsed the removal inside a local transaction, checked that the earlier function and both test receipts remained, then rolled the transaction back.
