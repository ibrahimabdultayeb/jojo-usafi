# ADM-WEBSITE — draft / preview / publish for the Website page, and an uploadable shop logo

Owner audit items **11** (Settings: no way to add the logo) and **13** (Website: "changes appear straight away").
Branch `granular/jojo-seo-researcher-8d507a`. One migration: `supabase/migrations/20261220110000_website_draft_and_logo.sql`.
Nothing here touched the hosted database, the Vault or a deployment.

## What changed, in plain English

**Item 13 — Website page.** Typing no longer changes the live site.
- Every edit (announcement strip, headline, supporting line, button words/link, promotion band, the six section switches) saves to a **draft** in a new table `site_content_drafts`. The storefront cannot read that table.
- The top card shows **"Unpublished changes"** (with what is waiting and who edited last) or **"Live — no unpublished changes"**.
- **Preview in English / Kiswahili** opens the real homepage with the draft laid over it and an orange **"Preview — not live"** bar (Kiswahili bar too).
- **Publish…** opens a confirm dialog listing exactly which fields will change; **Publish now** copies the draft to live in one database transaction, deletes the draft, writes the audit event and refreshes the storefront cache. **Discard draft…** (also confirmed) throws the draft away and shows live again.
- Old copy "Changes appear on the website straight away" is gone; the footer note now explains draft → preview → publish.

**Item 11 — Store settings logo.** The "uploading comes with the media screen" sentence is replaced by a real control: preview box, **Choose a logo / Replace logo / Save logo / Remove logo**. The storefront header and footer use the uploaded logo, and fall back to the built-in JOJO USAFI logo when none is set or it cannot be read.

## How customers are kept away from drafts (two independent locks)

1. **Database:** `site_content_drafts` has Row Level Security that admits only an Owner to read it, no role has insert/update/delete, and writes go only through three `SECURITY DEFINER` functions that re-check "is an Owner". Customers, Managers and Order staff read zero rows.
2. **Preview mode:** `/api/website-preview?mode=on` first requires signed-in, active staff with `website.manage`, then sets Next's httpOnly draft-mode cookie. On **every** read the storefront checks the cookie **and** that the caller is still that staff member, and reads the draft through *their own* session (so lock 1 applies again). A copied cookie in a stranger's browser shows no draft and no bar (asserted in `capture.mjs`). Without the cookie the storefront costs one cookie check and stays statically cached (build output: `/`, `/sw`, `/contact` … remain static).

## Permissions

| | Website draft / preview / publish / discard | Logo upload / replace / remove |
|---|---|---|
| Owner | yes | yes |
| Manager | no (page is read-only, no Publish button, preview refused) | **yes** (new capability `settings.logo`) |
| Order staff / customers / anon | no | no |

The Manager logo write goes through `jojo_set_shop_logo` (Owner **or** Manager) because `shop_settings` itself is Owner-only by policy; it also checks the asset lives in the `site-content` bucket.

## Logo storage rules
- PNG or WebP only (read from the file's own bytes, not name/MIME); **≤ 1 MB**; 64–4000 px; not banner-shaped. SVG is refused by name ("they can carry code"); JPEG refused (cannot be transparent).
- Stored in the existing **`site-content`** bucket at a **content-addressed path** `logo/<first 16 hex of SHA-256>.<ext>`; the same picture is never stored twice, and a replacement never overwrites the old file.
- A `media_assets` row is recorded; `shop_settings.logo_media_id` is set via the RPC; `catalogue` cache tag + layout revalidated.
- `jojo_media_is_public` now also admits the single asset `shop_settings.logo_media_id` points at, so the storefront (anonymous) can read just that record.
- Removing clears the pointer only; the file and record stay.

## Audit trail
`audit_events` rows (actor, label, time): `website.publish` (changed field names + before/after values for only the changed fields), `website.draft.discard`, `settings.logo.set`, `settings.logo.remove`. Verified in the DB tests.

## Files
- DB: `supabase/migrations/20261220110000_website_draft_and_logo.sql`; types added by hand to `src/lib/supabase/database.types.ts` (marked "regenerate after Lead applies").
- Website data layer: `src/lib/admin/website-draft.ts` (pure), `website-actions.ts` (save/discard/publish), `settings.ts` (`getWebsiteDraft`, `logoUrl`); `owner-actions.ts` lost `saveWebsiteAction` (nothing can write live content directly from the page any more).
- Preview: `src/app/api/website-preview/route.ts`, `src/lib/site-preview.ts`, `src/lib/site-content.ts` (`applyDraft`), `src/components/layout/PreviewBar.tsx`, `StorefrontLayout.tsx`; EN+SW strings `websitePreview.*` in both dictionaries.
- Logo: `src/lib/admin/logo.ts`, `logo-limits.ts`, `logo-actions.ts`, `src/components/admin/settings/LogoUploader.tsx`, `ShopSettingsEditor.tsx`, `src/lib/site-logo.ts`, `Logo.tsx`, `Header.tsx`, `Footer.tsx`; `permissions.ts` (+`settings.logo`); `media.ts` exports two format readers.
- UI: `src/components/admin/website/WebsiteSettings.tsx`, `src/app/(admin)/admin/more/website/page.tsx`. Styling uses only existing admin components/classes; no `admin.css` edits.

## How the Lead applies the migration (do this BEFORE deploying this branch)
1. Apply `supabase/migrations/20261220110000_website_draft_and_logo.sql` to the hosted project the usual way (e.g. `npx supabase db push`, or paste into the SQL editor). It is additive: one new table, five new functions, and a `create or replace` of `jojo_media_is_public` that only *adds* the shop-logo case. It does not alter existing rows.
2. Regenerate `src/lib/supabase/database.types.ts` (the hand-written entries match the migration) and, if desired, refresh `docs/qa/ADM-01/live-schema.json`; `live-schema.contract.test.ts` currently reads this migration for the new RPCs/table.
3. Then deploy. **Until the migration is applied, `/admin/more/website` errors** (it reads `site_content_drafts`) and logo upload fails at the RPC; the storefront itself is unaffected (it only reads the logo defensively and falls back to the built-in one).
4. No data migration: the existing live words stay in `shop_settings` and become the starting point; a draft only exists after someone edits.

## Verification (what actually ran)

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean (ignoring stale generated `.next/types`, which `next build` regenerates) |
| `npx eslint src` | clean |
| `npx vitest run` | **86 files / 918 tests pass** (new: `website-draft`, `logo`, `website-actions` incl. permission checks and "saving never revalidates the live site", `site-preview` incl. "no cookie → no lookups", "copied cookie without staff session → nothing", `applyDraft` isolation; updated: `concurrency`, `owner-actions.regression`, `WebsiteSettings`, `home-sections`, `live-schema.contract`) |
| `npm run i18n:check` | pass — 604 keys, en + sw in sync |
| `npm run schema:check` | pass (table list in generated types matches migrations) |
| `npm run build` | pass, using the **local** Supabase stack's keys (never hosted) |
| **Local Docker DB**: reset, then `npm run test:db:local` | **22 files pass, 344 tests pass, 4 skipped** (skips pre-existing); new suite `tests/db/23-website-draft-and-logo.test.ts` = 10 tests: draft invisible to anon/Manager/Staff, no direct table writes, save/publish/discard refused to non-Owners, invalid drafts rejected (incl. `//evil` and wrong types), stale-version detection, publish only the previewed version once with audit (actor, changed fields, before/after), discard audit, logo set/remove by Manager+Owner only, only the chosen logo publicly readable, other-bucket asset refused |
| Browser run (`capture.mjs`, Playwright Chromium against `next start` on the local stack) | **30 assertions pass** — see `capture-results.json` |

### Browser proofs (JPEG, each < 200 KB)
`01-website-clean` · `02-website-unpublished-changes` · `03-storefront-preview-bar` (draft visible + bar) · `04-storefront-preview-bar-kiswahili` · `05-customer-view-unchanged` (customer does not see the draft) · `06-publish-confirm` · `07-website-published` · `08-customer-view-published` · `09-website-discarded` · `10-settings-logo-empty` · `11-settings-logo-chosen` (preview before saving) · `12-settings-logo-svg-refused` · `13-settings-logo-saved` · `14-storefront-header-logo` · `15-storefront-footer-logo` · `16-storefront-builtin-logo-fallback` · `17-manager-settings-logo` · `18-manager-website-read-only`.
These are real browser screenshots of the built app on the local stack with throwaway staff logins (`seed-local-staff.mjs`). Reproduce: reset the local DB, `node docs/qa/ADM-WEBSITE/seed-local-staff.mjs`, start `next start -p 3111`, `node docs/qa/ADM-WEBSITE/capture.mjs`.

## Limits and honest notes
- **Admin text is English only** (existing admin design). EN+SW applies to the customer-facing parts: the two-language fields the page edits, and the new preview bar (`websitePreview.*` in both dictionaries, asserted in the Kiswahili proof).
- The "Granular" in-app browser could not render the admin pages in this session (screenshots unavailable), so the proofs use Playwright's Chromium instead. That is a headless-browser run on a local stack, not a hosted authenticated end-to-end test.
- **Shared local Docker stack:** other workers reset it repeatedly, wiping this migration. The suite and the browser run each passed on a fresh reset; for the final browser run I re-applied this one migration file to the then-current local DB with `psql` (local container only). The DB suite was not re-run after that, but nothing in the migration changed after its last passing run (only test type-casts changed).
- Publish copies the 21 website columns only (not `category_order`, not contact details). If someone edits live columns by another route while a draft exists, publish overwrites those 21 columns with the draft; the audit event records the before/after of exactly what changed.
- Preview is whole-site (any storefront page shows the draft while preview is on), not only the homepage; the bar is on every page.
- Managers cannot see drafts and the Website page stays Owner-only, matching the existing `shop_settings` policy.
