# Admin Forms and Page Widths

**Overview and lists now share a centred 1,600 px maximum.** The four tested pages keep their previous working width on a 1,366 px laptop. Store Settings still uses the default width until its page owner opts into the form tier.

## Shared Components

[English showcase at 1,024 px](forms-1024.jpg) · [Kiswahili at 390 px](forms-390.jpg) · [Kiswahili at 768 px](forms-768.jpg)

These three images show an isolated React fixture. The four components accept their text as props. Their code is under `src/components/admin/kit/`.

| Component | Behaviour |
| --- | --- |
| `JellyRadio.tsx` | A labelled group of same-name native radio inputs. Space selects, arrows move and select, disabled choices are skipped. Labels wrap. Errors belong to the group. |
| `SpringCheck.tsx` | A native checkbox with a separate description. Set `indeterminate` for a partial selection. The parent updates that flag when the selection changes. |
| `ScrubField.tsx` | A controlled number field for counts. Type and commit with Enter or blur. Empty drafts revert. Escape cancels a draft or drag. The grip accepts mouse and pen only. Arrows and the two buttons move by one step. Shift with an arrow moves by ten steps. Values snap to the grid starting at `min` and stay within bounds. Pass the unit, button labels, help and errors in the page language. |
| `PageHeader.tsx` | Title, optional breadcrumb, short description, actions and toolbar. A page gets an h1 by default. Use `headingLevel={2}` inside a larger page. The description and action group can wrap. |

The controls use the admin colour, radius and motion variables and local icons. Targets are at least 44 px, rising to 48 px on phones. The spring and jelly effects become short fades under reduced motion. No new package or page was added.

**Integration.** Import the named `FormsShowcase` export from `@/components/admin/kit/showcase/FormsShowcase` and render `<FormsShowcase locale={locale} />` on the kit page. It defaults to English, accepts `sw` and supports a `copy` override. The isolated samples show normal, disabled, mixed, error and boundary states. Reset restores the examples. Nothing is saved. The page and dictionary owners retain their files.

## Widths

The width rules are in `src/app/(admin)/admin/admin.css`. Measurements exclude horizontal padding. The sidebar and full-width top bar are unchanged.

| Tier | Maximum | Use |
| --- | ---: | --- |
| `wide` | 1,600 px | Default through `.admin-content` for Overview and lists. The shell also releases the legacy 1,360 px inner limit on the shared Overview and Journey dashboard roots. |
| `form` | 880 px | Put `data-admin-width="form"` on the Store Settings content wrapper at `/admin/more/settings`. Also use it around the short Cost Prices upload panel at `/admin/products/cost-prices`. Keep tables, results and staff or zone lists wide. |
| `reading` | 720 px | Use `data-admin-width="reading"` on a single column of copy, such as the setup or password recovery panel. Leave the surrounding sign-in layout intact. |

These are opt-ins for the next page pass. Apply the attribute to a normal wrapper inside the shell, around both the fields and their actions. An explicit `data-admin-width="wide"` is also available. No page has been opted in. The existing dashboard selector uses a route-level language wrapper with a heading inside its header. When those pages adopt the shared header, their owners can drop the old module cap and this compatibility rule together.

| Screen and sidebar | Overview before | Lists and settings before | All four after | Margin each side after |
| --- | ---: | ---: | ---: | ---: |
| 1,366 expanded | 1,007 | 1,007 | 1,007 | 34 |
| 1,366 collapsed | 1,211 | 1,211 | 1,211 | 34 |
| 1,920 expanded | 1,360 | 1,541 | 1,541 | 44 |
| 1,920 collapsed | 1,360 | 1,672 | 1,600 | 117 |
| 2,560 expanded | 1,360 | 1,672 | 1,600 | 335 |
| 2,560 collapsed | 1,360 | 1,672 | 1,600 | 437 |

Rounded CSS pixels measured inside the workspace, with space reserved for the browser scrollbar. At 2,560 px the dashboard gained 240 px and the lists gave up 72 px. At 3,440 px the same 1,600 px limit held.

## Before and After

All 48 images are fresh viewport captures of the local production builds. Chromium used reduced motion and a device scale factor of one. Larger images were scaled to 1,440 px wide after measurement.

| Page | Screen | Expanded | Collapsed |
| --- | --- | --- | --- |
| Overview | 1366 × 768 | [Before](1366-expanded-overview-before.jpg) · [After](1366-expanded-overview-after.jpg) | [Before](1366-rail-overview-before.jpg) · [After](1366-rail-overview-after.jpg) |
| Overview | 1920 × 1080 | [Before](1920-expanded-overview-before.jpg) · [After](1920-expanded-overview-after.jpg) | [Before](1920-rail-overview-before.jpg) · [After](1920-rail-overview-after.jpg) |
| Overview | 2560 × 1440 | [Before](2560-expanded-overview-before.jpg) · [After](2560-expanded-overview-after.jpg) | [Before](2560-rail-overview-before.jpg) · [After](2560-rail-overview-after.jpg) |
| Orders | 1366 × 768 | [Before](1366-expanded-orders-before.jpg) · [After](1366-expanded-orders-after.jpg) | [Before](1366-rail-orders-before.jpg) · [After](1366-rail-orders-after.jpg) |
| Orders | 1920 × 1080 | [Before](1920-expanded-orders-before.jpg) · [After](1920-expanded-orders-after.jpg) | [Before](1920-rail-orders-before.jpg) · [After](1920-rail-orders-after.jpg) |
| Orders | 2560 × 1440 | [Before](2560-expanded-orders-before.jpg) · [After](2560-expanded-orders-after.jpg) | [Before](2560-rail-orders-before.jpg) · [After](2560-rail-orders-after.jpg) |
| Products | 1366 × 768 | [Before](1366-expanded-products-before.jpg) · [After](1366-expanded-products-after.jpg) | [Before](1366-rail-products-before.jpg) · [After](1366-rail-products-after.jpg) |
| Products | 1920 × 1080 | [Before](1920-expanded-products-before.jpg) · [After](1920-expanded-products-after.jpg) | [Before](1920-rail-products-before.jpg) · [After](1920-rail-products-after.jpg) |
| Products | 2560 × 1440 | [Before](2560-expanded-products-before.jpg) · [After](2560-expanded-products-after.jpg) | [Before](2560-rail-products-before.jpg) · [After](2560-rail-products-after.jpg) |
| Store Settings | 1366 × 768 | [Before](1366-expanded-settings-before.jpg) · [After](1366-expanded-settings-after.jpg) | [Before](1366-rail-settings-before.jpg) · [After](1366-rail-settings-after.jpg) |
| Store Settings | 1920 × 1080 | [Before](1920-expanded-settings-before.jpg) · [After](1920-expanded-settings-after.jpg) | [Before](1920-rail-settings-before.jpg) · [After](1920-rail-settings-after.jpg) |
| Store Settings | 2560 × 1440 | [Before](2560-expanded-settings-before.jpg) · [After](2560-expanded-settings-after.jpg) | [Before](2560-rail-settings-before.jpg) · [After](2560-rail-settings-after.jpg) |

## Checks

**All five checks passed on `f511542d`.** The starting merge fast-forwarded to `87afe3c1`. The width change is `59f12d0a`.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | Passed, 915 keys across English and Kiswahili |
| `npm test` | Passed, 1,048 tests in 107 files, including five for quantity handling |
| `npm run build` | Passed, 224 static pages. Existing warnings in `PdpAddBar.tsx` and `PhotoZoom.tsx` remain. |

**Isolated components.** `node --test docs/qa/ADMIN-UI-KIT-C/controls.test.mjs` passed all nine tests. The [fixture](fixture.tsx) runs in Chromium without a route or database. It exercises Space, all four radio arrows, selection, disabled and mixed states, submitted values, typing, clamping, step buttons, Shift, mouse drag, Escape and a touch swipe. The swipe scrolled the page without changing the number. With a step of two, increasing 3 now lands on 4. The controls also retained their visible labels when disabled. Browser animation keyframes showed 300 ms transforms with ordinary motion and 120 ms opacity fades without transforms under reduced motion.

Header and showcase checks covered wrapping, reset and validation. The English and Kiswahili examples fit 390, 430, 768, 1,024, 1,366, 1,440, 1,920, 2,560 and 3,440 px. Only the isolated showcase contains the new controls. Page wiring and the central credits remain with the lead.

**Signed-in production builds.** Used `. ./scripts/dev/Use-LocalSupabase.ps1`, verified `http://127.0.0.1:54321`, and served Next on `127.0.0.1:3012`. The existing disposable Owner signed in without a password change. No orders, settings or staff details were changed. The screenshots compare the baseline and width builds. A separate 60-case run checked the four routes across the nine widths above, both desktop sidebar modes and the mobile shell. The three requested desktop sizes used English. Extra widths requested Kiswahili with `?lang=sw`. Page translation coverage belongs to the parallel language pass.

All measured pages were centred with no horizontal page overflow. At 390 and 430 px the existing Overview action strip extends 6 px into the 18 px gutter. Its internal scrolling remains for the Overview redesign. On Store Settings, temporarily applying each tier in the browser confirmed the 880 px and 720 px limits and the return to wide. A final signed-in check on `f511542d` passed all 16 cases at 1,366 and 2,560 px. Each local server was stopped by its own PID. Port 3012 was clear afterward. Nothing was pushed or deployed.

## React Bits Credits

Add **Jelly Radio, Spring Check and Scrub Field** to the existing React Bits heading in `THIRD_PARTY_NOTICES.md`. Keep the existing copyright and permission text. Append these three source lines under Sources.

```text
- https://reactbits.dev/micro/jelly-radio
- https://reactbits.dev/micro/spring-check
- https://reactbits.dev/micro/scrub-field
```

Suggested adaptation note for the same section

> Jelly Radio and Spring Check use native form inputs, local icons and reduced-motion fades. Scrub Field uses a typeable quantity input, accessible step buttons and a mouse or pen grip that leaves touch scrolling alone.

All three registry files were already in `docs/reference/reactbits/`. No registry or central notice files changed.
