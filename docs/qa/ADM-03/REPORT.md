# ADM-03 — staff notes and remaining admin risks
Baseline: setup `9d6fa3a`; implementation commits `0bb1901`, `9df4f9b`, `f52e42e`, `53efde1`, `b47bd8b`, `8b4e1ee`, `4b91b33`.
No migrations, restricted frontend files or storefront source changed. Lead's ADM-02 actor_type=staff correction retained.
## Built and fixed
- Order detail now has Add/Edit → Save/Cancel staff notes, 2,000-character limit, pending/duplicate-submit protection, error-retained drafts, focus return and page/list revalidation.
- Notes use only the authenticated session, staff authorization and RLS; compare the previous note so competing edits refuse. No service-role note write.
- R1: complete paginated reads for customers/history/totals, catalogue, reports/media, staff, zones, order history/dashboard, amendment choices, sync conflicts/state/bases/reference lookups and media checks.
- Exact counts, deterministic tie-break ordering and actual received-row offsets handle server caps; changed counts, missing pages and later failures return errors, never partial totals. Intentional recent/top-N previews remain labelled.
- R5: product, zone, website and business-settings saves compare the loaded updated_at; zero rows show “Someone else changed this — reload to see their changes.” Draft versions advance only after their own successful save.
- All three edited tables have updated_at in the saved schema and update triggers in migration source. Website/business share one shop_settings version, so cross-page collisions also refuse.
- R2: verified invitation identity precedes an existing session; a mismatched account is locally signed out first. Invalid/incomplete links never fall back to that account; password save rechecks the selected identity.
- R3/R5: failed invitation/profile and media-cleanup outcomes are explicit; bytes are retained if asset-record deletion fails; server-side self-role changes refuse.
- R4: corrected stale product sync guidance; Owner/Manager activity now includes existing audit records, with errors surfaced and role-gated reads.
## Verification
PASS: lint; TypeScript; Vitest **752 tests / 67 files**; i18n:check; schema:check; diff check; build. [Exact commands/results](gates.json), [runner](gates.mjs).
Build ran in this copy with [outbound networking blocked](offline-network.mjs); it reused existing cached storefront data and logged blocked refreshes. This is compilation evidence, not fresh data verification.
No database/API/SQL/Vault access, deployment or persistent server. No signed-in browser assertions, responsive screenshots or live permission claims.
## Signed-in acceptance — Owner / QA
1. Order staff, Manager, Owner: open an order with no note; add, edit, cancel and clear it. Reload detail/list; try 2,000 characters, double-click Save and a connection failure; ensure failed drafts survive.
2. Open the same note in two tabs; save A then B. B must refuse without overwriting A. Retry after reloading. Disabled/nonstaff/permission-refused saves must never say saved.
3. Manager/Owner: open a product and existing delivery zone in two tabs; save A, then B. Verify stale refusal, preserved input and unchanged A values; reload B and save again. New zones must still create normally.
4. Owner: repeat with Website and Settings, including one tab on each page; test repeated autosaves, EN/SW fields, section switches, fees and reservation values. Other roles remain denied.
5. QA on owned fixtures: exceed 1,000 customers/orders/products/lines; verify the oldest customer's history and totals against the fixture manifest. Simulate a smaller API cap and failure on page two; totals must include all pages or show recovery.
6. Invite a fixture staff account while signed into a different account; verify the displayed target email and local sign-out, then set its password. Test fresh browser, same account, expired/incomplete link, failed sign-out and another-tab account switch.
7. Owner: attempt self-demotion directly; it must refuse. Simulate Auth success/profile failure and photo-link/cleanup failures; read the partial-outcome messages and verify retained records before retrying.
8. Owner/Manager: check More → Activity after product/media/conflict changes; recorded audits should appear. Order staff must not query this audit feed. Missing audit writes are not invented.
9. Keyboard/focus, slow/error/retry/success and 390/430/768/1024/1440/1920/3440 widths remain live QA tasks; confirm dark-theme contrast, stable pending buttons and both language fields.
## Still open / Lead review
- Note attribution: orders has no note-specific editor/time columns. Session audit INSERT has no supporting policy; existing writer uses service role. Propose an atomic session-derived annotation audit/metadata RPC or trigger; do not label general order.updated_at as a note edit.
- Note privacy: source policy orders_self_read permits a customer to SELECT their own order row. Staff-only *editing* is enforced; note confidentiality needs Lead's column/read-boundary review (not verified live). Broader staff reporting access in R5 is unchanged.
- R3: product/audit, Auth/profile, Storage/link/audit and normal Sheets agreement writes remain separate transactions; media concurrent replacement and sync serialization still need transactional/compensating design. No automatic destructive account cleanup.
- R1: paginated reads are not one database snapshot; same-count edits during loading can still mix moments. For reconciled reporting/very large datasets, propose role-checked aggregate RPCs; current read failures hide partial numbers rather than presenting them as complete.
- R4/R6: no new standalone payment/customer/logo/purge/bulk-stock controls, expiry scheduler proof, missing staff/settings audit writers or live UI validation. No release approval implied.
