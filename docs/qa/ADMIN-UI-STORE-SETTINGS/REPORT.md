# ADMIN-UI W3 — Store Settings

Branch `granular/jojo-content-localisation-3dce0b` · started with `git merge --no-edit setup/granular-workspace-2026-12-09` (fast-forward to `3ca8ad90`).

## Result
Store Settings (`/admin/more/settings`) is rebuilt from the approved mockup, with today's fields only:
- one Save bar instead of saving each field as you leave it;
- a warning before leaving with unsaved changes, both for links inside the admin and for reloading or closing the tab;
- a section list that follows your scrolling on desktop, and tabs on phones;
- the 880 px form width.

The Alerts and Language & prices sections were not built. Validation and the two existing save actions are unchanged. There is no database migration.

Checked in English and Kiswahili at 390, 1440 and 2560 against the local database:
- all 6 runs passed;
- no sideways scrolling and nothing clipped;
- the only console error was the one caused on purpose by cutting the connection.

All 5 project checks pass. Every setting changed during testing is back to its original value (all were blank).

## What was built
| Part | What it does |
|---|---|
| Header | Uses the kit `PageHeader`: a back link to More, the title and the description. On the right, a progress line toward opening: "6 things are still needed before the shop opens", a 0–6 bar and "Next: WhatsApp number →", which scrolls to that field and focuses it. When nothing is missing it says "Everything needed before opening is set." |
| Width | `data-admin-width="form"` on the form column (fields plus the Save bar), as in the Kit C report. Measured at 354 px (390 phone), 841 px (1440 with the sidebar open) and 880 px (2560). |
| Section list | Shown when the page area is at least 1,000 px wide, judged from the content area, so it follows the sidebar state. It sits beside the form and stays in view. Each section shows "5 needed", "1 needed" or a tick, and the current section is highlighted as you scroll. Clicking a section scrolls to it smoothly (instantly under reduced motion). |
| Phone and tablet tabs | The existing Rubber Segment, 50 px tall, sticky under the top bar: *Contact · Holding · Social*. It follows the scrolling and jumps on tap. |
| Contact Details | WhatsApp number and Phone number in short fields, Email in a medium field, Shop address full width, and the logo. |
| Order Holding | *Warn after* and *Release stock after*, side by side, with a "min" unit. The note under them is the existing "Nothing expires while this is empty…" or "releases its stock after N minutes". |
| Social Links | Instagram, Facebook and TikTok: the three platforms the app stores. The mockup's YouTube row is left out because there is no such setting. |
| Field states | A "Needed Before Opening" tag on each missing item, taken from the server's `launchGaps()`. A "Changed" marker and a tinted border on edited fields. Errors appear under their field. |
| Who can do what | Unchanged. Only the Owner edits contact details and minutes; others see them disabled, with the existing "Only the Owner can change…" note. Social links follow `settings.socials`, and the logo follows `settings.logo`. |

**Kit pieces used**
- `PageHeader`.
- The form width tier.
- `.admin-kit` tokens.
- SwipeToast through `useAdminToast` for the "N changes saved" message.
- The existing Rubber Segment and admin `Button`. The Save button's busy spinner comes from `Button`.

**Kit pieces not used, and why**
- **SquishSwitch and JellyRadio:** none of today's fields is an on/off setting or a choice between options. In the mockup, switches and JellyRadio appear only in the Alerts and Language & prices sections, which are not to be built yet.
- **ScrubField for the minutes:** an empty minutes box deliberately means "not configured, nothing expires", and the page must not invent a default. ScrubField always holds a number, so it cannot show "not set". The approved mockup also draws these as typed fields with a "min" unit.
- **SpringCheck:** there are no checkboxes.

**Logo**
- The existing uploader is kept as it was. It **still saves immediately** through its own *Save logo* and *Remove logo* buttons, shows its own toast, and is not part of the Save bar.
- It passes the database's new version back to the page, so a Save after a logo change does not fail as out of date.

**Files**
- `src/components/admin/settings/StoreSettings.tsx` (new)
- `StoreSettings.module.css` (new, tokens only: no hex or rgb values)
- `store-settings-model.ts` and its test (new)
- `src/app/(admin)/admin/more/settings/page.tsx`
- both dictionaries and `title-case-keys.json`
- `ShopSettingsEditor.tsx` was removed: it is fully replaced, and nothing else imported it.
- Not touched: kit files, `admin.css`, `AdminShell.tsx`, `BranchedMenu.tsx`, `THIRD_PARTY_NOTICES.md`, the server actions and the database.

## The Save bar
**When it shows**
- Only while something differs from what is saved.
- It reads "2 unsaved changes" and lists the field names (*Phone number · Instagram*), with **Discard** and **Save Changes**.
- It sticks to the bottom of the screen next to the fields. On phones it sits above the bottom tab bar.
- Discard puts every field back.

**What counts as a change** (`store-settings-model.ts`)
- Spaces around a value don't count, and `030` minutes equal `30`, matching how the server stores them.
- Clearing a field counts as a change.
- A typing mistake in minutes counts as a change, so it is never silently dropped.

**Saving**
1. **Checks first, with the server's own rules:** phone numbers need their country code; minutes must be whole and above zero; Release must not come before Warn; each social link must be an https link to its own site.
   - If anything fails, nothing is sent. Each message appears under its field, focus goes to the first one, and the bar says "Check the marked fields, then save again."
   - The minutes messages stay under the minute fields (the G2 fix).
   - The same checks also run when you leave a changed field.
2. **Then the existing server actions, one after the other:**
   - `saveBusinessAction` handles the contact details and minutes, if any of them changed.
   - Then `saveSocialLinks` runs, if links changed, using the version the first call returned.
   - Nothing else is sent.
3. **While saving:** the Save button shows its spinner and is marked busy, the fields are read-only, and Discard is disabled.
4. **Success:** only when everything saved. A toast says "2 changes saved", the bar disappears, and the page refreshes its progress line.
5. **Failure:**
   - What you typed is kept.
   - Focus goes to the field the server named (phone, WhatsApp, a minutes field or a social link). Otherwise it goes to the bar's button, which becomes **Retry**.
   - The bar turns red with the reason.
   - There is no error toast. In testing at 1440, the toast landed on top of the bar and covered Retry, so the bar alone carries the error. It is announced as an alert.

**All-or-nothing feedback**
- The app has no single save that covers both groups. Contact details and minutes are a direct update that only the Owner may make. Social links go through the `jojo_save_social_links` database function, which also admits Managers.
- A truly atomic save would need a new combined database function, which means a migration, so I did not make one.
- Instead:
  - everything is checked before anything is sent;
  - each call uses the previous call's version, so a stale page fails before writing;
  - the bar never claims success unless both calls succeed.
- If only the second call fails, the bar says so exactly: "Contact details and order holding were saved. The social links were not: …". Only the social changes stay unsaved, with Retry.

## Leave warning
**What it catches**
- **Reload, closing the tab, or typing an address** while changes are unsaved: the browser's own "Leave site?" prompt (`beforeunload`). Confirmed in Chromium.
- **Any link inside the admin** (sidebar, phone tabs, breadcrumb, the More back link):
  - The page catches the click before Next.js starts the route and opens **"Leave Without Saving?"** with the count of changes.
  - **Stay On This Page** is the blue button and gets focus first; Esc also stays.
  - **Leave Without Saving** goes to the link. In testing it went to `/admin/orders`, and the typed email was not saved.

**What passes through without a warning:** links that open a new tab (Ctrl, Cmd, Shift, middle-click or `target`), downloads, mail and phone links, and jumps within the page (the section list).

**Not covered:**
- the browser's Back and Forward buttons within the admin, because Next.js has no supported way to stop them;
- signing out from the account menu, which is a form rather than a link.

Both are listed for the lead below.

## Kiswahili
**New keys:** 34, all under `admin.settings.*`, in English and Kiswahili. They reuse the existing settings terms: *mipangilio*, *kushikilia bidhaa*, *dakika*, *nembo*, *viungo vya mitandao*.

| English | Kiswahili |
|---|---|
| Contact Details · Order Holding · Social Links | Mawasiliano Ya Duka · Muda Wa Kushikilia Bidhaa · Mitandao Ya Kijamii |
| Tabs: Contact · Holding · Social | Mawasiliano · Akiba · Mitandao |
| On This Page | Kwenye Ukurasa Huu |
| Needed Before Opening · 1 needed / 5 needed | Inahitajika Kabla Ya Kufungua · 1 kinahitajika / 5 vinahitajika |
| Changed | Imebadilishwa |
| 2 unsaved changes | Mabadiliko 2 hayajahifadhiwa |
| Save Changes · Discard · Retry | Hifadhi Mabadiliko · Futa Mabadiliko · Jaribu Tena |
| 2 changes saved | Mabadiliko 2 yamehifadhiwa |
| Leave Without Saving? · Stay On This Page | Uondoke Bila Kuhifadhi? · Baki Kwenye Ukurasa Huu |
| min | dak |

**Title Case:** short labels (section headings, tabs, buttons, the tag and the dialog title) are Title Case. They are registered in `title-case-keys.json` as one line in alphabetical position: `admin.*` comes before `meta.*`, at the top of the list. Sentences stay in sentence case.

**Fit:** at 390 px the longest labels (*Inahitajika Kabla Ya Kufungua*, *Hifadhi Mabadiliko*, *Baki Kwenye Ukurasa Huu*) wrap or fit, and nothing is cut off. In the desktop section list, *Muda Wa Kushikilia Bidhaa* takes three lines beside "1 kinahitajika". That is readable, but the column is narrow (196 px, as in the mockup).

## Verification
**Setup**
- A production build (`next build`, then `next start -p 3015`) against the local Supabase stack only, `http://127.0.0.1:54321`, sourced with `scripts/dev/Use-LocalSupabase.ps1`.
- A guard script refused to build or start unless that was the address and no hosted access token was set.
- The browser blocked every request that wasn't to localhost.
- Signed in as the local disposable owner `proof.owner@example.test`. The password was not changed.
- Chromium with reduced motion. The phone size used touch and the mobile viewport.

**What each run checked**
| Check | 390 EN | 390 SW | 1440 EN | 1440 SW | 2560 EN | 2560 SW |
|---|---|---|---|---|---|---|
| Page language (`<html lang>`) | en | sw-TZ | en | sw-TZ | en | sw-TZ |
| Form column width | 354 | 354 | 841 | 841 | 880 | 880 |
| Section list / tabs | tabs | tabs | list | list | list | list |
| Sideways scroll, clipped text | none | none | none | none | none | none |
| Jump to Social Links (list or tab follows) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Save bar: count and field names | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| In-app link opens the dialog, focus on Stay, URL unchanged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Stay keeps the edits | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Bad phone: nothing sent, message under field, focus there | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Release before Warn: message under the minute field, focus there | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Discard empties the bar | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Real save: toast, bar gone, values survive a reload | – | ✓ | ✓ | – | – | – |
| Connection cut: input kept, red bar, **Retry** focused; Retry saves once back | – | ✓ | ✓ | – | – | – |
| Leave Without Saving goes to the link, nothing saved | – | – | ✓ | – | – | – |
| Browser close or reload prompt (`beforeunload`) | – | – | ✓ | – | – | – |
| Console errors | none | offline only | offline only | none | none | none |

**Unit tests:** `store-settings-model.test.ts` has 21 tests. They cover change tracking (spaces, minutes, typos, clearing, partial saves), the checks, the save plan, matching a server message to its field in both languages, and the leave rules: other pages, a language switch, external links, same-page jumps, modifier keys, middle click, `_blank`, downloads, mail and phone links, and clicks something else already handled.

**Screenshots** (small JPGs; the 2560 ones are scaled to 1280 px wide)
| | 390 | 1440 | 2560 |
|---|---|---|---|
| Page | [EN](390-en-page.jpg) · [SW](390-sw-page.jpg) | [EN](1440-en-page.jpg) · [SW](1440-sw-page.jpg) | [EN](2560-en-page.jpg) · [SW](2560-sw-page.jpg) |
| Save bar | [EN](390-en-savebar.jpg) · [SW](390-sw-savebar.jpg) | [EN](1440-en-savebar.jpg) · [SW](1440-sw-savebar.jpg) | [EN](2560-en-savebar.jpg) · [SW](2560-sw-savebar.jpg) |
| Leave warning | [EN](390-en-leave.jpg) · [SW](390-sw-leave.jpg) | [EN](1440-en-leave.jpg) · [SW](1440-sw-leave.jpg) | [EN](2560-en-leave.jpg) · [SW](2560-sw-leave.jpg) |
| Error: bad phone | [EN](390-en-error.jpg) · [SW](390-sw-error.jpg) | [EN](1440-en-error.jpg) · [SW](1440-sw-error.jpg) | [EN](2560-en-error.jpg) · [SW](2560-sw-error.jpg) |
| Error: minutes (G2) | [EN](390-en-minutes-error.jpg) · [SW](390-sw-minutes-error.jpg) | [EN](1440-en-minutes-error.jpg) · [SW](1440-sw-minutes-error.jpg) | |
| Error: connection, with Retry | [SW](390-sw-server-error.jpg) | [EN](1440-en-server-error.jpg) | |
| Saved toast | [SW](390-sw-saved-toast.jpg) | [EN](1440-en-saved-toast.jpg) | |

## Settings changed during testing, and restored
All changes were on the local database only.

**Before testing:** all nine fields were blank: WhatsApp, phone, email, address, both minutes and the three social links. There was no logo. The values were recorded before the first save.

| Setting | Test value saved | Restored to | Times saved and restored |
|---|---|---|---|
| Phone number (`phone_e164`) | `+255222110456` | blank | 6 |
| Instagram (`instagram_url`) | `https://www.instagram.com/jojousafi_test` | blank | 6 |

The six times were:
- an early run that stopped halfway; the restore script then put both values back;
- a rerun at 1440 EN;
- two full runs, each saving and restoring once at 1440 EN and once at 390 SW.

Each test save was followed by its own restore save (the Retry test also blanks both fields).

**Typed but never saved:** email `test@example.test` (the Leave Without Saving and close-prompt tests), WhatsApp, address and minutes (the validation tests, discarded). The logo was not touched.

**Restore check:** a final script reloaded the page and confirmed that all nine fields match the values recorded before testing: *"restored: every field matches the original"*.

**Side effect:** the Activity Log now lists these local test saves as "settings updated" entries. The values are restored, but the history of the saves remains, as it should.

No orders, emails or staff changes were made.

## Checks
All five ran on the final code (`69fbaf71`). The report commit after it adds only documents.

| Check | Result |
|---|---|
| `npx tsc --noEmit` | pass |
| `npx eslint src --quiet` | pass |
| `npm run i18n:check` | pass: 1,695 keys, en + sw in sync |
| `npm test` | pass: 1,114 of 1,114 in 115 files, including the 21 new ones. The Title Case test covers the new labels. |
| `npm run build` | pass: compiled successfully, with only the two existing storefront warnings (`PdpAddBar.tsx`, `PhotoZoom.tsx`). |

## Notes for the lead
**Kit gaps, wrapped locally in this page**
- The kit has no Save bar or confirmation dialog. Both live in `StoreSettings.module.css`, the dialog using the native `<dialog>`. They are good candidates for the kit once a second page needs them.
- `ScrubField` cannot be empty, so it cannot show "not set". That's fine for counts, but it rules out optional numbers like these minutes.
- `PageHeader`'s actions slot sizes to its content, so the progress bar's width follows the length of its sentence (about 290 px in English on desktop, nearly full width on a phone). That works, but the page can't set it without a new prop.

**Toasts over sticky bars**
- `.admin-toasts` is fixed at the bottom right, and on wide screens it covers a sticky bottom bar. This page avoids it by not toasting failures.
- Other pages with a bottom bar will meet the same problem. A small bottom offset for toasts while a Save bar is open would fix it in one place (`admin.css` or the toast kit, which aren't mine).

**Leave warning gaps**
- Back and Forward within the admin, and Sign out from the account menu, are not intercepted.
- A shared "unsaved changes" guard in the shell could cover the account menu.
- Back and Forward would need Next.js support.

**Other**
- `title-case-keys.json` got one new line at the top: `admin.*` keys sort before `meta.*`. Other page workers adding `admin.*` lines there may conflict on that spot; it's an easy merge.
- Kept unused but present in the dictionaries: the old `reach`, `saveSocials` and `loading` settings keys. They are harmless; remove them in a later tidy if nothing else needs them.

## Commits
| Commit | What |
|---|---|
| `848f95ff` | 1: the redesigned page renders (form tier, section list and phone tabs, progress, Save bar, leave warning, change-tracking tests) |
| `6b26a851` | 2: failures stay in the Save bar with Retry (no toast over it); leave dialog centred |
| `23f49b3a` | 3: Retry only after a server failure; singular "needed" in Kiswahili |
| `92d54c0d` | report draft and screenshots |
| `69fbaf71` | 4: dropped one unused dictionary key |
| this report | final report |

Nothing was pushed or deployed.
