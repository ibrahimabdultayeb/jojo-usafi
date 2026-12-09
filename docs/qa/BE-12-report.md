# BE-12 - Kiswahili Sheet descriptions

Owner: Jojo Backend / Codex. Status: AUTHOR + offline verification, ready for review.
Base: b94132b (BE-11 committed), branch granular/jojo-backend-a8abb4.
Working tree was clean before BE-12. No merge or rebase needed this turn.

## Outcome and changed files

- src/lib/sheets/columns.ts: optional, Sheet-owned DESCRIPTION SW; never appended.
- src/lib/sheets/rows.ts: parse SW as Sheet-owned reference content outside EN bases.
- src/lib/sheets/plan.ts: compare stored SW independently; preserve row safety holds;
  produce the exact "Kiswahili description older than English" report line using
  both content rows' updated_at timestamps.
- src/lib/sheets/descriptions.ts: shared product-and-locale-scoped writer. English
  behavior retained; SW insert/update uses English display_name as placeholder.
- src/lib/sheets/create.ts: use the shared writer for both locales on new drafts.
- src/lib/sheets/run.ts: read both locales/timestamps, apply and audit SW changes,
  honor descriptionSw field restrictions, count each updated product once, and
  refresh persisted timestamps for final reporting after relevant writes.
  Description errors now fail the run and suppress recording a false agreement;
  description-only edits avoid an empty products update.
- src/lib/sheets/descriptions.test.ts: 24 isolated offline cases, including actual
  sync orchestration with an in-memory database and mock Sheet gateway.
- docs/GOOGLE_SHEET_SYNC.md: operator contract, deliberate blank-cell semantics.
- This handoff report and a short brain/STATE.md checkpoint.

**Blank-cell choice:** missing, empty or whitespace-only DESCRIPTION SW does
nothing. It never implicitly blanks an existing translation. Clearing SW needs
a separately approved data operation; no clear command was introduced.
EN explicit clearing remains unchanged. Names stay English; usage_notes untouched.

## Fresh verification

| Command | Result |
| --- | --- |
| npm run typecheck | PASS |
| npm run lint | PASS, no warnings |
| npm test -- --reporter=dot | PASS: 617 tests, 48 files, including 24 BE-12 cases |
| npm run schema:check | PASS: 24 migrations, 462 statements; static only |
| git diff --check | PASS |

Tests cover EN/SW update and insert isolation, other-product isolation, empty-cell
preservation, optional headers, legacy-plan parity, first-contact SW updates,
idempotent comparison, invalid/duplicate/conflicted rows, draft creation, missing
SW on creation, timestamps, exact report copy, dry-run behavior, applied events,
field restrictions, failed writes, and EN-only edits creating SW staleness.

Initial typechecks exposed a local Unicode transport issue and test-fixture
typing errors; these were fixed before the final passes. Original Unicode was
restored from Git. Vitest retains its existing config-loader advisory.

## Limits and next action

No Sheet writes, database writes, SQL execution, live sync, credential access,
build, browser check, deployment or push. All database-like operations above
were in-memory test doubles. The schema check reads SQL; it does not execute it.

No changes to catalogue/queries.ts or ProductView. The Owner's approval of human
drafts and the EP10-A02 data rewrite still gate storefront reading.

The staleness signal uses whole-row timestamps, not description-specific history.
It prompts review; it does not approve, clear or regenerate translations.
Concurrent changes and database constraints remain unverified against a live
service. Existing sync writes are sequential, not a multi-row transaction.

Next: Lead reviews/integrates this commit. Any live Sheet column setup and sync
verification require a separately authorized run; this author-only task did neither.
