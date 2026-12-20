# Staff Navigation in Kiswahili

The sidebar, rail tooltips, profile menu, breadcrumb, phone tabs and Sheet now follow the remembered admin language. The English wording is unchanged. Visible labels use Title Case. No CSS, layout, permission or account changes.

## Screenshots

Desktop images are crops from 1,440 × 900. The phone images show the 390 × 844 viewport.

| View | Kiswahili | English |
| --- | --- | --- |
| Sidebar and breadcrumb | [Expanded](sw-expanded.jpg) | [Expanded](en-expanded.jpg) |
| Rail with tooltip | [Usawazishaji Wa Katalogi](sw-rail.jpg) | [Catalogue Sync](en-rail.jpg) |
| Profile menu | [Mmiliki](sw-profile.jpg) | [Owner](en-profile.jpg) |
| Phone navigation | [Tabs](sw-phone.jpg) | [Tabs](en-phone.jpg) |
| Phone Sheet | [Top](sw-sheet.jpg) · [End](sw-sheet-end.jpg) | [Top](en-sheet.jpg) · [End](en-sheet-end.jpg) |

## Verification

- **Language.** Selected each language with `?lang=`, followed Orders and reloaded without the query. The page, shell and document language agreed. Also checked the Website Journey, Cost Prices and Edit Product titles, account and count labels, keyboard tooltips, touch navigation, hover and Escape. Folded sections stayed folded through a language change.
- **Fit.** All 14 links fit on one line inside the 276 px sidebar at 1,366 × 768, 1,440 × 900 and 2,560 × 1,440, and in the 390 px Sheet. All 84 rail tooltip measurements passed across both languages. The widest Kiswahili navigation tooltip was 184 px rounded up. At 768 px high the sidebar scrolls vertically by 57 px. No horizontal clipping.
- **Local production build.** Chromium signed in as the existing disposable Owner on port 3012 with Supabase at `http://127.0.0.1:54321`. No password change or sign-out submission. The server was stopped by PID. Nothing was pushed or deployed.
- **Checks on `0be38416`.** `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (1,661 keys), `npm test` (1,093 passed) and `npm run build` passed. The build logged a Webpack cache warning and the existing storefront warnings in PdpAddBar and PhotoZoom.

New keys live under `admin.shell` in both dictionaries. `AdminShell.tsx` passes translated text to the existing tooltip, and `BranchedMenu.tsx` tracks sections by stable ID. The title-case test now checks both dictionaries. The existing language selector via `?lang=sw` or `?lang=en` remains unchanged.
