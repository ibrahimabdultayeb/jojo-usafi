# CONTENT-03 — copy review of the 17 `adminCatalogue.*` keys

Status: complete (review only; no dictionary or component edits). Owner: Jojo — Content & Localisation.

## Scope and evidence

- **Base:** `setup/granular-workspace-2026-12-09` merged into this branch by fast-forward (HEAD `c7bedb1`). The working tree was clean before review.
- **Reviewed:** the 17 `adminCatalogue.*` keys in `src/lib/i18n/dictionaries/en.ts` (lines 10–28) and `sw.ts` (lines 18–36).
- **Traced:** `src/components/admin/CatalogueStates.tsx`, `AdminState.tsx`, `CatalogueWorkspace.tsx`, `src/app/(admin)/admin/inventory/{page,error,loading}.tsx`, `src/app/(admin)/admin/more/media/{page,error,loading}.tsx`, `src/lib/catalogue/admin.ts`, `src/lib/admin/authorize.ts`, `src/lib/admin/permissions.ts`, `src/app/(admin)/admin/layout.tsx`, `src/lib/i18n/client.tsx`.
- **Tone baseline:** existing admin states in `PageRecovery.tsx`, `admin/not-found.tsx`, `StaffManager.tsx`, `ZonesManager.tsx` and the `AdminShell.tsx` nav labels.
- **Kiswahili baseline:** existing `sw.ts` vocabulary (`Haipatikani` = out of stock, `idadi` = quantity, `Jaribu tena`, `Inapakia …`, `Muhtasari`).
- **Fit:** I inspected Frontend's existing UI-01 captures at 390 px: `inventory-en-forbidden`, `inventory-sw-forbidden`, `inventory-sw-error`, `inventory-en-empty`, `media-sw-empty`, `inventory-sw-filtered` and `inventory-sw-slow`. I captured no new screenshots. For the proposed text I estimated fit by comparing character counts with lines that already fit in those captures.
- **Evidence level:** source tracing plus Frontend's isolated-fixture screenshots. This is **not** an authenticated runtime check. Nothing was run against the database, and the dictionaries and components were not changed.

> **Important context:** the admin root layout has no `LocaleProvider`, and `useLocale()` falls back to `defaultLocale = "en"` (`client.tsx` lines 40–47, `config.ts` line 18). Staff therefore **only ever see the English text today**. The Kiswahili keys appear only in the UI-01 harness. This matches DECISIONS.md, where admin is English-first in V1. The English fixes below are the ones that reach staff now. The Kiswahili fixes keep the dictionary honest for when a Kiswahili admin is switched on.

## When each message appears

| # | Real situation | Code path | Keys shown |
| --- | --- | --- | --- |
| T1 | **No session.** `authorize()` returns `reason: "signed_out"` (rare, because middleware normally redirects to sign-in first) | `page.tsx` line 9 → `CatalogueForbidden signedOut` | `forbiddenTitle`, `forbiddenBody`, `signIn` |
| T2 | **Account switched off or not a staff account.** `reason: "not_staff"` | `page.tsx` line 9 → `CatalogueForbidden` | `forbiddenTitle`, `forbiddenBody`, `back` |
| T3 | **Role lacks `products.view`.** Only Order staff (`reason: "forbidden"`) | `page.tsx` line 9 → `CatalogueForbidden` | `forbiddenTitle`, `forbiddenBody`, `back` |
| T4 | **The database says this person is not staff.** `jojo_is_staff` returns `false` → `CatalogueForbiddenError` | `page.tsx` line 14 → `CatalogueForbidden` | `forbiddenTitle`, `forbiddenBody`, `back` |
| T5 | **Identity could not be confirmed.** `jojo_is_staff` errored or returned a non-boolean | `admin.ts` line 61 throws → route `error.tsx` → `CatalogueRecovery` | `errorTitle`, `errorBody`, `retry`, `back` |
| T6 | **The products query failed** | `admin.ts` line 78 throws → `error.tsx` → `CatalogueRecovery` | `errorTitle`, `errorBody`, `retry`, `back` |
| T7 | **The route is loading** | `loading.tsx` → `CatalogueLoading` | `loading` |
| T8 | **Any admin loading state has lasted more than 12 s.** This covers catalogue loading **and** the admin-wide "Opening workspace", "Loading workspace" and "Opening page" states | `AdminState.tsx` lines 20–23 | `slow`, `reload` |
| T9 | **The catalogue returned zero product records** for verified staff | `CatalogueWorkspace` line 47, with `products.length === 0` | `inventoryEmpty` or `mediaEmpty`, `emptyBody`, `products` → `/admin/products` |
| T10 | **Products exist but none match the search, tab or brand** | `CatalogueWorkspace` line 47, with `products.length > 0` | `filteredTitle`, `filteredBody`, `clear` |

**Key facts that drive the verdicts:**
- Only the **Owner** holds `staff.manage` (`permissions.ts` lines 34–52), so a Manager cannot grant catalogue access or switch an account back on. `authorize()` itself says "Ask the Owner to switch it back on", and `StaffManager` says "Ask your Owner if you need access".
- T5 (identity unconfirmed) never reaches an empty or zero-stock screen. It goes to the error boundary, which is correct. Frontend's UI-01 fix holds.
- A product with zero stock still appears as a card with an "Out of stock" badge. T9 therefore means **no product records at all**, not "no stock".
- `/admin/products` reads the same `getAdminCatalogue()`, so in T9 the Products page is empty too. Products enter the catalogue from the product sheet, through Catalogue sync, which can still show "Not connected yet". There is no "Add product" control in the admin.

## Verdict table

Verdicts: **OK** means keep the text as it is. **CHANGE** means apply the proposed text. **OWNER-REVIEW** means a decision is needed before the text can be fixed. "—" means no change. 🗣 means a native Kiswahili reviewer should confirm the proposed SW before it ships.

| Key | EN (current) | SW (current) | Verdict | Proposed EN | Proposed SW | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| `forbiddenTitle` | Catalogue access unavailable for this account | Akaunti hii haina ruhusa ya kufungua katalogi | **CHANGE** (EN) | You don’t have access to the catalogue | — (SW is already direct and accurate) | (a) "Unavailable" sounds like a temporary outage, which might make staff retry or wait, but T2–T4 are permission states. (e) Admin's existing pattern is short and direct ("Owner access required"). Shorter, and it fits 390 px in 2 lines (the current text already takes 2). **For T1 (signed out), see the new keys under change 1.** |
| `forbiddenBody` | Your account cannot view this catalogue. Ask the Owner or a Manager for access. | Akaunti yako haina ruhusa ya kuona katalogi hii. Omba ruhusa kwa Mmiliki au Meneja. | **CHANGE** | Your account can’t view the catalogue. Ask the Owner for access. | Akaunti yako haiwezi kuona katalogi. Omba ruhusa kwa Mmiliki. 🗣 | (a) **Not true:** only the Owner has `staff.manage`, so a Manager cannot grant access or switch an account back on (T2, T3). It also reads falsely in T1, where the person is simply signed out. (b) Pointing to the one person who can act is the real next step. (e) Matches `StaffManager` ("Ask your Owner…") and `authorize()` ("Ask the Owner…"). |
| `back` | Back to overview | Rudi kwenye muhtasari | OK | — | — | Matches the nav label "Overview" and the admin 404 button exactly. `Muhtasari` is consistent with `sw.ts` ("Muhtasari wa agizo"). Fits on one line. |
| `signIn` | Sign in again | Ingia tena | OK | — | — | The button is right. The title and body shown beside it in T1 are wrong; see change 1 (two new keys). |
| `errorTitle` | We could not load the catalogue | Hatukuweza kupakia katalogi | **CHANGE** (EN, polish) | We couldn’t load the catalogue | — | (a) True for both T5 and T6. (e) The admin's sibling recovery title is "We couldn’t load this page", with a contraction and a curly apostrophe. Match it. |
| `errorBody` | We could not verify access or load the latest information. Try again; no stock quantities are shown until loading succeeds. | Hatukuweza kuthibitisha ruhusa au kupakia taarifa za karibuni. Jaribu tena; kiasi cha bidhaa hakitaonyeshwa hadi taarifa zipakie. | **CHANGE** | We couldn’t confirm your access or load the latest catalogue, so no stock figures are shown. Try again. If it keeps failing, tell the Owner. | Hatukuweza kuthibitisha ruhusa yako au kupakia katalogi ya sasa, kwa hiyo hatuonyeshi idadi ya bidhaa zilizopo. Jaribu tena. Tatizo likiendelea, mjulishe Mmiliki. 🗣 | (a) The current text is truthful, and it correctly says figures are hidden rather than zero. Keep that guarantee. (b) It gives no route if retrying keeps failing, so add one. The "Try again; no stock…" semicolon sentence is hard to read. SW: "taarifa za karibuni" is non-standard (use "ya sasa" or "za hivi karibuni"), "kiasi" should be "idadi" for counted stock to match `sw.ts`, and "hadi taarifa zipakie" is awkward. Fit: about 5 lines in SW at 390 px against 4 today. That is acceptable, because the state has no other content. |
| `retry` | Try again | Jaribu tena | OK | — | — | A clear action. Identical to `sw.ts` `tryAgain`. |
| `loading` | Loading catalogue | Inapakia katalogi | OK | — | — | True for T7. Follows the `sw.ts` pattern "Inapakia kikapu chako". Fits on one line (seen in `inventory-sw-slow-390`). |
| `slow` | This is taking longer than usual. | Inachukua muda mrefu kuliko kawaida. | OK | — | — | True after 12 s, and natural in SW. It is shown on **every** admin loading state (T8), and the generic wording suits that. The namespace note is under the observations. |
| `reload` | Reload page | Pakia ukurasa tena | OK | — | — | A clear next step. "Pakia upya ukurasa" is an equally good alternative, so no change is needed. |
| `inventoryEmpty` | Your inventory is empty | Hakuna bidhaa kwenye orodha ya stoo | **CHANGE** | No products yet | Bado hakuna bidhaa 🗣 | (a) **Misleading:** "inventory is empty" reads as "you have no stock". The real state (T9) is *zero product records*, because zero-stock products still show as "Out of stock" cards. In the 390 px capture it sits directly under "Out of stock 0" and "Stock quantities in units", which reinforces the wrong reading. (e) Matches the admin pattern "No delivery zones yet". SW drops the colloquial "stoo", which appears nowhere else in `sw.ts`. Fits on one line. |
| `mediaEmpty` | No products in the media library | Hakuna bidhaa kwenye maktaba ya picha | OK | — | — | It says "no products", not "no photos", so it is accurate for T9. `emptyBody` explains where products come from. SW is natural and wraps cleanly to 2 lines (`media-sw-empty-390`). |
| `emptyBody` | Products will appear here when they are added to the catalogue. | Bidhaa zitaonekana hapa zikiongezwa kwenye katalogi. | **CHANGE** | Products appear here once they’re added to the catalogue. If you expected to see products, tell the Owner. | Bidhaa huonekana hapa zikishaongezwa kwenye katalogi. Kama ulitarajia kuona bidhaa, mjulishe Mmiliki. 🗣 | (b) The current text is passive: staff cannot add products in the admin, so it offers no action. In production, an empty catalogue for verified staff is almost certainly a setup or data fault (201 products are expected), so the useful next step is to tell the Owner. It fits in 3 lines at 390 px. |
| `products` | View products | Angalia bidhaa | **OWNER-REVIEW** | Interim: Back to overview (reuse `back`). If Catalogue sync is live: Open catalogue sync | Interim: Rudi kwenye muhtasari. If sync is live: Fungua usawazishaji wa katalogi 🗣 | (b) **Dead end:** it links to `/admin/products`, which reads the same empty catalogue, so staff land on a second empty page. Everyone who can see this state (Owner, Manager) also holds `catalogue.sync`, so linking to Catalogue sync is technically possible. But that page can still say "Not connected yet". The Owner or Lead should decide which one to use. |
| `filteredTitle` | No products match | Hakuna bidhaa zinazolingana | OK | — | — | True for T10 and short. The "0 of N products" counter above it supplies context. Fits on one line in SW. |
| `filteredBody` | Try another search or filter. Your other products are still available. | Jaribu utafutaji au kichujio kingine. Bidhaa zako nyingine bado zinapatikana. | **CHANGE** | Try a different search or filter. All your products are still here. | Jaribu utafutaji au kichujio kingine. Bidhaa zako zote bado zipo. 🗣 | (a) "Available" is a **stock term** on this page: there is an "Available" column and an "In stock" badge, so the sentence can read as a stock claim. In SW it is worse: "zinapatikana" belongs to the same family as `sw.ts` "Haipatikani" (= out of stock). "Still here" or "bado zipo" says what is meant: the filter removed nothing. "Other" is also wrong, because no products are showing. The same length or shorter. |
| `clear` | Clear filters | Ondoa vichujio | OK | — | — | It resets every filter it claims to (search, tab, brand, sort). The EN matches the filter-bar button text exactly. SW is natural. |

**Totals:** 9 OK · 7 CHANGE · 1 OWNER-REVIEW. Every proposed SW string (🗣) needs a native reviewer before release. Of the current SW strings, `errorBody` is the only one I would hold back from shipping as it stands.

## Changes for Frontend to apply

In priority order. Items 1–4 fix wording that is **untrue** in a real state, and the English versions reach staff today. Items 5–7 are clarity and tone fixes. Add each change to both `en.ts` and `sw.ts`. `npm run i18n:check` will enforce that the two dictionaries have the same keys.

1. **Give the signed-out state its own words (T1).** Add two keys and branch on `signedOut` in `CatalogueForbidden` (`CatalogueStates.tsx` line 12):
   - `adminCatalogue.signedOutTitle`: EN "You’re signed out" · SW "Hujaingia kwenye akaunti" 🗣
   - `adminCatalogue.signedOutBody`: EN "Sign in again to view the catalogue." · SW "Ingia tena ili kuona katalogi." 🗣
   - Keep `signIn` as the button. Today a signed-out person is told to ask for access they already have.
2. **`forbiddenBody`:** change to "Your account can’t view the catalogue. Ask the Owner for access." / "Akaunti yako haiwezi kuona katalogi. Omba ruhusa kwa Mmiliki." The current text tells staff to ask a Manager, who cannot grant access.
3. **`inventoryEmpty`:** change to "No products yet" / "Bado hakuna bidhaa". The current text reads as "zero stock" when there are actually zero product records.
4. **`filteredBody`:** change to "Try a different search or filter. All your products are still here." / "Jaribu utafutaji au kichujio kingine. Bidhaa zako zote bado zipo." This removes the stock word "available" / "zinapatikana".
5. **`errorBody`:** use the proposed text in the table. It keeps the "no figures shown" guarantee, adds an escalation route and fixes the SW grammar.
6. **`emptyBody`:** use the proposed text in the table. It adds "If you expected to see products, tell the Owner."
7. **`forbiddenTitle`** → "You don’t have access to the catalogue". **`errorTitle`** → "We couldn’t load the catalogue". English only; keep the SW.
8. **`products` (blocked on OWNER-REVIEW):** until the Owner or Lead decides, point the empty-state button at `/admin` and reuse `back`. If they confirm Catalogue sync is live, use "Open catalogue sync" with `/admin/more/catalogue-sync` instead. Either way, stop sending staff to the empty Products page.

**Re-check after applying:** run `npm run i18n:check`. Recapture only `inventory-{en,sw}-{forbidden,empty,filtered,error}-390` plus one signed-out capture, which the UI-01 pack does not include.

## Observations outside the 17 keys

These are not part of this review's verdicts. They are noted so the right owner can pick them up.

- **The Kiswahili admin can't be reached.** There is no `LocaleProvider` in the admin layout, so all of the SW above is dormant. If a Kiswahili admin is ever switched on, the surrounding page is still hard-coded English: page titles and subtitles, filter tabs, the search placeholder, "N of M products", "Stock quantities in units", the filter-bar "Clear filters", card badges, and the loading labels "Opening workspace", "Loading workspace" and "Opening page". `inventory-sw-filtered-390` already shows that language mix. This is a Lead scope decision, as UI-01 itself noted.
- **Namespace.** `slow` and `reload` live under `adminCatalogue` but appear on every admin loading state. They should eventually move to a shared admin namespace, so a future catalogue-only edit can't change the wording everywhere by accident. This is not urgent, and the current wording is generic enough.
- **Two clear-filter controls.** In the filtered-empty state, the filter-bar "Clear filters" link and the empty-state button are both visible (`inventory-sw-filtered-390`). Design Critic should decide whether that is intended.
- **T4 edge case.** If the database says an app-approved Owner is not staff, the forbidden text tells the Owner to "Ask the Owner". This is rare and signals a data fault, so no copy change is proposed, but QA-02 should note it.

## Limitations

- **Source plus screenshots only.** There was no authenticated runtime, no live sign-out, role switch or outage, and no database access of any kind.
- **Fit is estimated.** Fit for the proposed text is estimated from line lengths in the existing 390 px captures, not rendered. Frontend's recapture after applying the changes is the real check.
- **Kiswahili needs a native speaker.** The SW judgements are mine, not a native speaker's. Every 🗣 string needs native sign-off, especially `errorBody`, `signedOutTitle` and the Catalogue sync term "usawazishaji".
- **No screen-reader check.** Screen-reader announcements (`role="alert"` on the error body, `role="status"` on slow) were not audited.

Status: **complete, awaiting Frontend changes and Owner decision on `products`.**
