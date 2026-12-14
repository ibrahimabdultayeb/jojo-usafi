import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
const base='docs/qa/QA-03b/';
const e=JSON.parse(readFileSync(base+'results.json','utf8'));
if(e.fatal||!e.final)throw new Error('Runner not complete');
const counts=Object.fromEntries(['PASS','FAIL','BLOCKED'].map(s=>[s,e.results.filter(r=>r.status===s).length]));
const jpgs=readdirSync(base).filter(n=>n.endsWith('.jpg'));const bytes=jpgs.reduce((n,f)=>n+statSync(base+f).size,0);if(bytes>=3000000)throw new Error('Screenshot budget exceeded');
const rows=e.results.map(r=>'| '+r.name+' | '+r.status+' |').join('\n');
const ledger=e.final.rows.map(r=>'| '+r.kind+' | '+r.on_hand_delta+' | '+r.reserved_delta+' | '+(r.actor_admin_id===e.actors.manager?'Manager fixture':r.actor_type)+' |').join('\n');
const report=[
'# QA-03b - local admin browser E2E',
'',
'Verified: 14 December 2026 (UTC).','',
'Outcome: '+counts.PASS+' PASS, '+counts.FAIL+' FAIL, '+counts.BLOCKED+' BLOCKED across '+e.results.length+' scenarios. **Not a release pass.**',
'',
'## Scope, target and setup','',
'- Tested application: setup commit b34b2a08e09d6ee618ac924ba678c8088d48cb1e on granular/jojo-qa-902893.',
'- Requested merge of main failed because no local main exists. The explicitly named setup branch merged successfully. No other checkout was substituted.',
'- Local stack status passed. API http://127.0.0.1:54321; database port 54322. Next dev on http://127.0.0.1:3003.',
'- No hosted Supabase, Vault credentials, Sheet access, deployment, reset or schema mutation. Local keys came from sanitized CLI status. Browser routing and server fetch reject nonlocal hosts.',
'- Playwright Chromium, 1440 x 1000 CSS pixels, reduced motion, English. Real form sign-in; synthetic local fixtures clearly labelled LOCAL QA03B. This is authenticated browser plus direct database evidence, not a visual audit or hosted acceptance.',
'- Product prices, family/category and approved image copied from an existing local catalogue row; checkout used an existing local delivery zone. Cart SKU/quantity seeded in browser localStorage; checkout details and submission exercised through the real form. Replay sent the exact captured keyed Next server-action request.',
'',
'## Scenario results',
'',
'| Scenario | Result |',
'| --- | --- |',
rows,
'',
'The final run is results.json. Earlier initial-harness-results.json, second-harness-results.json and third-harness-results.json are diagnostic attempts, not additional final passes. Corrections: radio vs tab selector, service-only RPC replaced with the real checkout server action, first-visit language chooser handled, and waiting for streamed pages to settle before classifying blockers.',
'',
'## Inventory and order counts','',
'- Final fixture SKU: '+e.sku+'; product: '+e.productId+'.',
'- Manager actor: '+e.actors.manager+'; Order-staff actor: '+e.actors.order_staff+'.',
'- Starting inventory and ledger: zero. Receipt +20, stock count -2 to 18, damaged-item count -13 to 5. Each wrote exactly one row with the signed-in Manager actor.',
'- Damage via Set counted stock intentionally calls jojo_count_stock: kind is stock_count and reason is Damaged or expired items removed. A dedicated damage_loss movement through failed delivery was not exercised because order detail is blocked.',
'- One final customer order: '+(e.orders??[]).join(', ')+'. Exact keyed request replay returned replayed=true and the same order. Exactly one reservation row of 2 units; no duplicate reservation.',
'- Final on hand '+e.final.stock.on_hand+', reserved '+e.final.stock.reserved+', available '+e.final.stock.available+'. Both on-hand and reserved equal the sums of their ledger deltas.',
'- Completed orders 0; payments 0; sale rows 0; cancellation releases 0 in the final fixture. These are unexecuted blocked lifecycle outcomes, not passing exactly-once assertions.',
'- Two unauthorized stock RPC attempts (Order staff and anonymous) were refused; ledger unchanged. Manager inventory UI succeeded. Order staff inventory/product edit access denied. Manager had no Owner-settings save controls. Signed-out inventory redirected to sign-in.',
'',
'| Movement | On-hand delta | Reserved delta | Actor |',
'| --- | ---: | ---: | --- |',
ledger,
'',
'## Blocking finding QA03B-01: app and local schema do not match','',
'Severity: high; blocks all admin order management in this checkout.',
'',
'Steps: sign in as a local Manager or Order staff; visit /admin/orders or the newly placed order at /admin/orders/'+(e.orders?.[0]??'<id>')+'.',
'',
'Expected: order list/detail renders, with confirm, preparation, dispatch, payment and cancellation available according to role.',
'',
'Actual: error recovery appears; no lifecycle controls. Server throws Could not read the orders / could not read order detail. Direct API reproduction of ORDER_SELECT returns PostgreSQL 42703: column orders.staff_note does not exist (order-diagnostic.json). SQL inspection confirms the column is absent.',
'',
'Cause evidence: the running local database has migration 20261210142147 named order_staff_notes_private. Its recorded statements create public.order_staff_notes, transfer notes, revoke old grants, and drop public.orders.staff_note. That migration is absent from this worktree and setup b34b2a0. Therefore this is an integration/schema compatibility blocker; it is not evidence that the migration itself is defective.',
'',
'File suspects: src/lib/admin/orders.ts ORDER_SELECT (line 35) and staff-note read/write integration. Source migrations here still define orders.staff_note. No application fix or database rollback attempted; a coherent integration is larger than a tiny QA fix.',
'',
'Next action: lead integrates the matching ADM-04 application and migration changes into the setup candidate, then reruns this local runner. Do not re-add the customer-readable note column merely to bypass the blocker. Confirm/prepare/dispatch, cash fulfilment, repeated completion/cancellation and stock release still require passing evidence.',
'',
'## Evidence, checks and retained state','',
'- Screenshots: '+jpgs.map(f=>'['+f+']('+f+')').join(', ')+'. Total '+bytes+' bytes; below 3 MB.',
'- Node syntax checks for QA scripts and git diff --check run. App code unchanged; no new build/typecheck/unit-suite claim.',
'- Early checkpoints: d37dafe (scope), d06330c (runner), 0bb6439 (inventory/schema evidence). Final commit hash is supplied in the handoff.',
'- All browser contexts closed by runner. Disposable local products, users and orders are retained for inspection; there is no broad cleanup. Earlier runner attempts have their own unique QA03B SKUs/actors recorded in their JSON files.',
'- Dev server remains available on port 3003; local Supabase remains running. No servers started in a blocking foreground terminal.',
'- Limitations: no other widths, Kiswahili, keyboard-only flow, slow/offline state matrix or dedicated loss-writeoff E2E claim. No completed-order cancellation was attempted. Hosted release acceptance remains outstanding.',
''
].join('\n');
writeFileSync(base+'REPORT.md',report);
writeFileSync(base+'summary.json',JSON.stringify({counts,screenshotBytes:bytes,sku:e.sku,stock:e.final.stock},null,2));
console.log(JSON.stringify({counts,screenshotBytes:bytes}));
