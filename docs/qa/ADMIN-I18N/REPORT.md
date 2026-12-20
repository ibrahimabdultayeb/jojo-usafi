# ADMIN-I18N — Kiswahili across the staff admin

Branch `granular/jojo-content-localisation-3dce0b` · merged `setup/granular-workspace-2026-12-09` (bd88dbc0) first · text binding only, nothing restyled.

## Result
A staff member who picks Kiswahili now sees Kiswahili across all 13 verified screens, at phone (390×844) and desktop (1440×900) widths. This covers page content, buttons, filters, sheets, confirmations, toasts, empty, error and loading states, server messages, dates (`20 Des 2026`) and the order timeline. The choice is remembered: each screen was opened without `?lang` in the address and still came up in Kiswahili with `<html lang="sw-TZ">`.

Four things are still English:
- **The sidebar, top bar and phone tab bar.** They live in `AdminShell.tsx` and `BranchedMenu.tsx`, which another worker owns. Every string they render is listed below with proposed Kiswahili.
- **Records and names.** Staff names, customer names, product names, amounts, order numbers and phones are deliberately unchanged.
- **Three server-side corners.** These are listed under "Still English" with reasons.
- **There is no on-screen language switch yet.** Kiswahili is picked with a `?lang=sw` link (see the next section).

Nothing was restyled. No CSS, class or layout changes, and no English wording changed. The one long-label spill found is noted below and left for the redesign.

## How the language is chosen and remembered
- **Picking.** Add `?lang=sw` (or `?lang=en`) to any `/admin` address.
  - `src/middleware.ts` stores the choice in the cookie `jojo_admin_lang`: path `/admin`, httpOnly, SameSite=Lax, one year, Secure on https.
  - It skips link prefetches, so hovering a link can't flip the language.
- **Server pages** read it through `adminLocale()` / `adminCopy()` in `src/lib/admin/locale.ts`.
  - Outside a request (unit tests), they fall back to English. That's why existing English-asserting tests are unchanged.
- **Client components** read it through `AdminLocaleProvider` in `src/components/admin/AdminLocale.tsx`.
  - It wraps the storefront's own `LocaleProvider`, so `useLocale()`, `useAdminCopy()` and `useAdminLocale()` all agree.
  - A `?lang=` in the current address wins over the remembered value.
- **Document language (task item 6).** `src/app/(admin)/admin/layout.tsx` renders `<html lang>` from the cookie (`sw-TZ` / `en` through `localeTag`), and the provider keeps it in step on client navigation. Verified `sw-TZ` on all 26 captures.
- **Gap: no visible switch.** The admin has no on-screen "Kiswahili / English" button. Catalogue Sync's own results toggle is the only one. The natural home is the staff block or menu in `AdminShell.tsx`, the sidebar worker's file. It needs only a link to the current page with `?lang=sw` / `?lang=en`, because the middleware already remembers it. I did not add it, because that would be a visual change in a file I was told not to touch.

## What was translated, by group
All new copy lives under a new `admin.*` namespace in `src/lib/i18n/dictionaries/en.ts` and `sw.ts`. `npm run i18n:check` now reports 1622 keys in sync. English values were copied from the old literals word for word.

| Group | Screens and pieces |
|---|---|
| 1 · Orders | Orders list (columns, status names, filters, counts, empty states); an order (steps, "next step" card, items, totals, customer and delivery, payment, WhatsApp greeting, timeline sentences and who did them); actions and sheets (advance, mark paid, cancel with its 8 reasons, failed delivery with its 5 reasons, amend); staff note; Order Issues and resolving one; the server messages behind all of these (`actions.ts`, `staff-note-actions.ts`, `resolve-issue.ts`, `authorize.ts`). |
| 2 · Overview | Greeting and date, range picker, compare switch, demo-data banner, the Right now queue, summary cards, Website Journey, Reports (`more/analytics`). |
| 3 · Catalogue | Products list (badges, counts, empty states), product editor (status chips, photo panel, stock figures, read-only notes), cost prices, Inventory, Media Library and photo-upload checks, Customers list and customer detail. |
| 4 · Settings | More hub (tiles, "signed in as", role summary), Store Settings and launch gaps, logo upload and checks, Team & Permissions (roles, "last active"), Delivery Zones, Catalogue Sync, Activity Log, Website (sections, column names, draft, publish and discard messages). |
| 5 · Shared states | Loading label, sheet close button, save badges, notice dismiss; list toolbars, the settings motion copy and toasts follow the remembered language. Error, forbidden and missing-page screens already followed the admin language and were checked. |
| 6 · Document `lang` | See above. Done in group 1 alongside the cookie. |
| 6b · Follow-ups from the capture run | Activity Log: recorded action codes (`settings.updated` → *Mipangilio imebadilishwa*), fixed subjects (*Mipangilio ya duka*, *nembo*, *tovuti*) and the field names inside each entry. Order detail: the English line checkout stores in delivery instructions (`Preferred delivery time: 08:30`) now shows as *Muda anaopendelea kuletewa: 08:30*. Both translate at display only; the stored records and the English view are unchanged. |

Stored English records are kept as data and translated where they are shown: cancellation and failed-delivery reasons, payment preference, launch-gap labels, website column names, product badges, audit codes and the delivery-time line.

## Term choices
Aligned with the storefront's Kiswahili and simple shop-floor words.

| English | Kiswahili used | Note |
|---|---|---|
| Order / Orders | Agizo / Maagizo | Replaced the older loan word "Oda" in the list toolbar and Website Journey, matching the storefront's checkout. |
| Order stages | Agizo jipya · Linasubiri uthibitisho · Limethibitishwa · Linaandaliwa · Linasafirishwa · Limekamilika · Limeghairiwa · Halikufikishwa | `li-` agreement with *agizo*. |
| Stock | Akiba | |
| Inventory (page) | Stoo | What shop staff actually say. |
| Available / On hand / Reserved | Inapatikana / Iliyopo / Iliyotengwa (lists: Imetengwa) | |
| Delivery / Delivery zone | Usafirishaji / Eneo la usafirishaji | |
| Rider | Dereva | |
| Owner / Manager / Order staff | Mmiliki / Meneja / Mhudumu wa maagizo | |
| Checkout | kukamilisha agizo | |
| Catalogue Sync | Usawazishaji wa katalogi | |
| Website / Draft / Publish | Tovuti / Rasimu / Chapisha | |
| Logo | Nembo | |
| Dates | `sw-TZ` (e.g. *20 Des 2026, 14:59*) | Shown with `whenWords` / `whenExactly`. |

Kept as they are: amounts (`TSh 68,000`), order numbers (`JU-000007`), SKUs, phones, product, brand, customer and staff names, *WhatsApp*, *Google Sheet*, *Product Master* (the sheet tab's real name) and *Jojo Usafi*.

## Verification (390×844 and 1440×900, Kiswahili)
**Setup**
- Production build (`next build` + `next start -p 3015`) against the local Supabase stack only, `http://127.0.0.1:54321`, sourced with `scripts/dev/Use-LocalSupabase.ps1`.
- A guard script refused to start unless that was the address and no hosted access token was set.
- The browser blocked every request that wasn't to localhost.

**Account and safety**
- Signed in as the local disposable owner `proof.owner@example.test`. Owner access is needed for Team & Permissions.
- The password was not changed. Pages were only opened: no orders placed, no emails sent, no settings saved.

**Run**
- Kiswahili was picked once with `/admin?lang=sw`. Every screen below was then opened *without* `?lang`.
- The 26 captures are `docs/qa/ADMIN-I18N/{390|1440}-{screen}-sw.jpg`, about 50 KB each.

| Screen | File stem | `<html lang>` | English left in page content |
|---|---|---|---|
| Overview | `overview` | sw-TZ | none |
| Orders | `orders` | sw-TZ | customer name only |
| An order (first in the list, JU-000007) | `order` | sw-TZ | staff name in the timeline only |
| Order Issues | `order-issues` | sw-TZ | none |
| Products | `products` | sw-TZ | none |
| A product (EP01-A01) | `product` | sw-TZ | *Product Master* (sheet tab name) |
| Inventory | `inventory` | sw-TZ | none |
| Customers | `customers` | sw-TZ | customer name only |
| More hub | `more` | sw-TZ | staff name only |
| Store Settings | `settings` | sw-TZ | none |
| Delivery Zones | `zones` | sw-TZ | none |
| Staff (Team & Permissions) | `staff` | sw-TZ | staff names and emails only |
| Activity Log | `activity` | sw-TZ | staff names only (after fix 6b) |

**How "English left" was checked**
- The text of `<main>` (everything except the sidebar, top bar and tab bar) was scanned for about 70 common English admin words. That included the folded details inside Activity Log entries.
- The first pass caught the raw Activity Log codes and the delivery-time line. Both are fixed in 6b, and the second pass came back clean apart from the names listed.

## Long Kiswahili labels: clipping and overflow
**Method**
- Every visible text element in `<main>` was checked for text wider than its own box.
- It was also checked for anything poking past the right edge of the screen (outside sideways-scrolling strips and tables).
- Screen-reader-only text is excluded.

**Results**
- No screen scrolls sideways at either width.
- **One spill, phone width only. Product editor → Stock (Akiba) figures.** Each figure label sits in a 59 px slot.
  - *Inapatikana* (Available) needs 74 px and *Iliyotengwa* (Reserved) needs 73 px, so both run to the edge of their tile.
  - *Iliyopo* fits, and the English words fit (59/59).
  - The text is still fully readable, not cut, but it touches the tile border.
  - Left as is (no restyle). It's an easy one for the redesign: let the label wrap, or give the three tiles a little more room at 390 px.
  - Shorter words were considered but rejected, because they would break the agreed *Inapatikana / Iliyotengwa* terms used on Inventory and Products.
- **False alarms, for the record.**
  - Overview's custom-range *Hadi* / *Ghairi* sit off-screen in both languages because that panel is closed (`visibility: hidden`).
  - The Right now chips (*Ya kuthibitisha*, *Ya kuandaa*, …) cut off at the edge because that strip scrolls sideways by design, in English too.
- **Wraps, but fine:**
  - *Linasubiri uthibitisho* takes two lines in the order step tracker at 390 px.
  - *Mapato yaliyokusanywa* and *Maagizo yaliyokamilika* take two lines in the Overview cards.
  - Both layouts already allow wrapping.

## Sidebar and header (not edited): strings with proposed Kiswahili
`src/components/admin/AdminShell.tsx`, `src/components/admin/BranchedMenu.tsx` and `src/app/(admin)/admin/admin.css` were not touched. This is everything they show or announce, read from the source. Where a Kiswahili key already exists, it is named, so the sidebar worker can bind to it instead of adding a duplicate. Proposed labels use Title Case like the English labels and the existing page titles.

**How to bind.** In AdminShell, `const t = useAdminCopy()` (or `useAdminLocale()` for the locale) from `@/components/admin/AdminLocale`. It already sits inside `AdminLocaleProvider`, and that is the remembered language, not just `?lang`.

**Navigation labels** (`OPERATIONS`, `MANAGEMENT`, the phone tab bar, the rail tooltips, and the page title in the top bar via `adminTitle(section.label)`)

| English | Proposed Kiswahili | Existing key to reuse |
|---|---|---|
| Overview | Muhtasari | `journey.overview` |
| Home (phone tab for Overview) | Mwanzo | — new |
| Orders | Maagizo | `admin.orders.title` |
| Order Issues | Matatizo Ya Maagizo | `admin.issues.title` (sentence case) |
| Products | Bidhaa | `admin.products.title` |
| Inventory | Stoo | `admin.more.items.inventory.label` |
| Customers | Wateja | `admin.customers.title` |
| Reports | Ripoti | `admin.reports.title` |
| Delivery Zones | Maeneo Ya Usafirishaji | `admin.zones.title` (sentence case) |
| Catalogue Sync | Usawazishaji Wa Katalogi | `admin.sync.title` (sentence case) |
| Media Library | Maktaba Ya Picha | `admin.more.items.media.label` |
| Team & Permissions | Timu Na Ruhusa | `admin.team.title` |
| Store Settings | Mipangilio Ya Duka | `admin.settings.title` |
| Activity Log | Kumbukumbu Ya Shughuli | `admin.activity.title` |
| Website | Tovuti | `admin.website.title` |
| More (tab and fallback title) | Zaidi | `admin.common.more` |
| Section heading: Operations | Kazi Za Kila Siku | — new |
| Section heading: Management | Usimamizi | — new |
| Edit Product (title on `/admin/products/[sku]`) | Hariri Bidhaa | already inline, but switches on `?lang` only |

**Header, brand and account**

| English | Proposed Kiswahili | Note |
|---|---|---|
| Workspace (breadcrumb) | Eneo La Kazi | |
| View store | Tazama duka | `admin.common.viewStore` |
| STAFF WORKSPACE (under the logo) | ENEO LA WAFANYAKAZI | Longer than the English. Check it fits the lockup. |
| JOJO USAFI | unchanged | brand |
| Owner / Manager / Order staff (`ROLE_LABELS` under the staff name and in the account label) | Mmiliki / Meneja / Mhudumu wa maagizo | `adminToolbar.owner` / `.manager` / `.order_staff` |

**Screen-reader and tooltip text**

| English | Proposed Kiswahili |
|---|---|
| Skip to content | Ruka hadi kwenye maudhui |
| Workspace sidebar | Upau wa pembeni wa eneo la kazi |
| Expand sidebar / Collapse sidebar (label and tooltip) | Panua upau wa pembeni / Kunja upau wa pembeni |
| Jojo Usafi Staff workspace (logo link) | Eneo la kazi la wafanyakazi wa Jojo Usafi |
| Admin navigation | Menyu ya dashibodi |
| Breadcrumb | Njia ya ukurasa |
| Open navigation (phone menu button) | Fungua menyu |
| Navigation (phone menu sheet title) | Menyu |
| All admin pages | Kurasa zote za dashibodi |
| Mobile admin navigation (tab bar) | Menyu ya chini |
| Opening page (navigation loading label) | Inafungua ukurasa |
| Sign out | Toka (`admin.more.signOut`) |
| `{initials} {name} {role} account` | `{initials} Akaunti ya {name}, {role}` |
| `{name} · {role}` tooltip | same pattern, with the role translated |

**Other notes for the sidebar worker**
- `AdminToastProvider locale={sw ? "sw" : "en"}` and the page title read `?lang` directly (`useSearchParams().get("lang") === "sw"`). Both should use `useAdminLocale()`, so they follow the remembered choice. Until then:
  - toast wording is already compensated inside `motion/Toast.tsx`;
  - but the Website Journey, cost prices and Edit Product titles switch only when `?lang=sw` is in the address.
- `BranchedMenu.tsx` has no English of its own. It shows the section and item labels it's given.
  - It keys its folded sections by `section.label`. Once labels are translated, key them by a stable id, so a folded section stays folded when the language changes.
  - It also has no accessible name for the counts (*5*, *3*). Consider `aria-label` "{count} mapya" / "{count} wazi" when it's rebuilt.
- **Language switch.** This is the natural place for the missing Kiswahili / English switch (see "How the language is chosen").

## Still English, and why
Outside the sidebar (above), this is everything a Kiswahili-reading staff member can still meet in English.

| Where | What | Why it is still English |
|---|---|---|
| Catalogue Sync | The headline sentences returned by a sync run in `src/lib/sheets/actions.ts` (about 26). | They are built inside the sheet sync engine, and many embed sheet column names and row numbers. A safe conversion needs code-keyed results translated on display, not string swaps. Left for a focused follow-up. The results panel around them (`SyncResults`, `BreakdownPanel`) already switches language, through its own long-standing inline Kiswahili rather than the dictionaries. |
| Delivery Zones fee, product editor prices | Validation reasons from `parseMoneyInput` (e.g. an amount that isn't a whole number). | They come from the shared money parser, which the storefront also uses. Changing its messages belongs with the money module, not an admin text pass. |
| Any action that hits an unexpected database error | The raw database message, passed through `readable()`. | Known codes have Kiswahili messages. Unknown ones show the database's own text so the problem can still be reported exactly. |
| Order timeline, Activity Log | Free text that people typed (a staff note, an "other" cancellation reason, a customer's delivery instructions). | This is data, shown as written. |
| Inventory and Activity stock lines | A stock movement with no recorded reason shows its raw kind (e.g. `adjustment`). | This is a database value with no reason text to translate. Rare in practice. |
| Activity Log | An action code or field added in future that is not yet in `admin.activity.actions` / `fields`. | It falls back to the recorded code, so nothing is ever hidden. Add the key when a new code is introduced. |
| Team & Permissions | The quoted link name "Set or reset your password" inside the Kiswahili "added, but the email could not be sent" message. | It names the link on the sign-in page, which is still English, so the new staff member can find it. Translate the two together if sign-in is localised. |
| Sign-in, setup, forgot and set-password screens | Not part of this pass. | They sit outside the signed-in admin (ADM-MOTION G3 area) and were not re-checked here. |
| Everywhere | Brand and product words: *WhatsApp*, *Google Sheet*, *Product Master*, *Jojo Usafi*, *DEMO*; names, SKUs, amounts, order numbers, phones. | Proper names and records, kept unchanged on purpose. |

## Checks
Run on the final code (`af100496`). The report commits only add documents.

| Check | Result |
|---|---|
| `npx tsc --noEmit` | pass (exit 0) |
| `npx eslint src --quiet` | pass (exit 0) |
| `npm run i18n:check` | pass: 1622 keys (dictionaries 1573, showroom 42, badges 2, categories 5), en + sw in sync |
| `npm test` | pass: 1043 of 1043 |
| `npm run build` | pass: compiled successfully. Only the two existing storefront warnings (`PdpAddBar.tsx` unused `quantity`; `PhotoZoom.tsx` ref in effect cleanup). |

Tests were changed only to add stubs for the new `@/lib/admin/locale` / `AdminLocale` imports, in `catalogue-consumers.test.ts`, `catalogue-routes.test.ts` and `WebsiteSettings.test.ts`. No assertion changed.

## Commits
| Commit | What |
|---|---|
| `cd1a969a` | 1/6: language remembered (cookie, `<html lang>`), Orders, order detail, actions and sheets, staff note, Order Issues, server messages |
| `220bb204` | 2/6: Overview, Reports, Website Journey; *Agizo/Maagizo* in the journey |
| `3fa85800` | 3/6: Products, editor, cost prices, Inventory, Media Library, Customers, photo-upload messages |
| `ad816e46` | 4a/6: More hub, Store Settings, logo, Team & Permissions; toasts follow the remembered language |
| `5bed27d2` | 4b/6: Delivery Zones, Catalogue Sync, Activity Log, Website, with server messages |
| `3831a495` | 5/6: shared states (loading, sheet close, save badges, notice dismiss) |
| `af100496` | 6b: Activity Log codes, subjects and fields; delivery-time line on the order |
| `e3997610` + this report | captures and report |

No push and no deployment.
