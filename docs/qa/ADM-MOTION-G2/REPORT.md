# ADM-MOTION G2: Settings, Zones, Catalogue Sync, Website and More hub

**All five areas animate, and settled screens match main exactly.** Every one of the 20 settled views (5 screens × 1440×900 / 390×844 × motion on / reduced) has an old/new capture pair with **0 changed pixels**. The 73 frame strips are below. All five checks pass. My own R0-rubric estimates are **More hub 9.1, Store Settings 8.9, Delivery Zones 8.9, Catalogue Sync 8.8 and Website 8.8**. Four screens are just under the 9 target, for reasons given under Scores. No push or deploy.

- **Base:** merged `setup/granular-workspace-2026-12-09` (B shell and E lists included) as `25c25a36`. It had no conflicts. "Main" for parity is the setup tip `6843a235`. The only source differences from it are my 11 G2 files.
- **Environment:** `. ./scripts/dev/Use-LocalSupabase.ps1` reported `http://127.0.0.1:54321` and was re-run after a terminal restart. My launcher refused any non-loopback URL. Production `next start -p 3005` was used, and only my own server was stopped, by its recorded PID. The disposable Owner came from `docs/qa/ADM-WEBSITE/seed-local-staff.mjs` (it already existed). Nothing was reset.
- **Local writes, all restored:**
  - A test logo was uploaded and removed: 4 uploads and 4 removals.
  - A zone was saved unchanged, switched off and re-activated, and one zone was moved up and put back.
  - Website drafts were saved and discarded. Nothing was published.
  - Sync "Check first" (a dry run) failed with "not connected" and recorded nothing.
  - A final settled recapture of the same build matched the pre-strip captures pixel for pixel, which confirms the restore.

## What changed, per screen

Everything reuses the shared primitives (Collapse, Appear, GlideIndicator, Button `state`, `useAdminToast`, CountTo, AnimatedList keyed rows, Sheet). Only transform and opacity animate, plus grid rows via Collapse. Timings come from the `--admin-*` tokens. I did not edit `ui.tsx`, `admin.css`, `AdminShell.tsx`, `motion/*`, the storefront or any shared component. A small shared module, `settings/motion-parts.tsx` + `settings-motion.css`, composes the primitives:
- **NoticeSlot:** Collapse + Appear, opens its space smoothly and takes no room when empty.
- **Progress:** an indeterminate bar.
- **useFlash / Flash:** a brief 600 ms glow.
- **G2_COPY:** the new labels.

**1. Store Settings and logo** (`ShopSettingsEditor`, `LogoUploader`)
- **Upload progress:** during upload, an indeterminate bar runs along the bottom of the preview and the preview dims. Locally the server gives no percentage, so the bar is honest about that.
- **Logo cross-fade:** a new or chosen logo cross-fades over the old one, 200 ms in and 160 ms out. The outgoing picture keeps its loaded element.
- **Save and remove:** each shows its server message as a toast. Focus and a 600 ms ✓ land on "Replace/Choose logo". Before, the focused Save/Remove button disappeared and focus fell to the page.
- **Validation messages:** they open in a NoticeSlot instead of popping. The minutes check ("Enter a whole number…") now opens directly under the two minute fields; at the top of the page it was offscreen while the person typed. Server errors keep their place at the top.
- **Saves:** they keep A2's button states and the "Settings Saved" toast.

**2. Delivery Zones** (`ZonesManager`)
- **List:** rows use AnimatedList keyed mode (`items/getKey/exit/reorder`). They enter on load, would fold away on removal, and glide to a new position.
- **Editing:** Edit and Activate use the merged Sheet.
- **State changes:** the state badges (Active / Switched off, fee / Free delivery) cross-fade, and the card's dimming fades.
- **Save:** shows busy, or ✕ on failure. Success toasts "Zone Saved" or "Zone Activated", and the saved row glows once the refreshed list arrives.
- **Validation:** the editor's own message opens smoothly.

**3. Catalogue Sync** (`SyncManager`, `SyncResults`)
- **Language switch:** the English/Kiswahili highlight is one GlideIndicator pill that travels between the buttons. It shows only while travelling (see parity).
- **Panels:** the result card, the history panel and a new breakdown each open with Collapse.
- **Counters:** Products, Need a decision and Sync issues tween with CountTo. A tile mirrors StatTile's markup and keeps the plain digits.
- **Running sync:** a progress strip ("Syncing With The Sheet…" / "Checking The Sheet…") opens while a run is in progress. Then a toast gives the outcome, with Try Again on errors.
- **Conflict list:** uses keyed rows, so a resolved conflict folds away.

**4. Website settings** (`WebsiteSettings`)
- **Draft save:** shows the SaveState badge plus a "Draft Saved" toast. An error toast offers Try Again.
- **Publish and Discard:** each keeps its confirm Sheet. The confirm button shows busy, or ✕ if refused. The trigger shows ✓ once the action lands, and the server's message is toasted. This replaces the green line that popped in.
- **Discard highlights:** every field the discard restores glows briefly.
- **Other motion:** the live/draft badge cross-fades, the Preview links fade between usable and blocked, and the "Saving your last change" hint uses Appear.
- **Draft confirm:** drafts still save on blur with no confirm sheet. Adding one would change how editing works.

**5. More hub** (`more/page.tsx`, new `more/MoreTiles.tsx`)
- **Entrance:** tiles rise in (opacity + 8 px, 200 ms, 24 ms apart, capped at 6). This happens only on the first in-app open per session; a revisit doesn't replay. Hydration of a hard load is skipped so painted tiles never blink.
- **Hover and press:** 120 ms, with a .99 press.

**6. Less motion:** no travel, glide or scale. Short opacity fades stay, using the 120 ms quick token because the shared reduced tokens shrink base/exit to 1 ms. The progress bar becomes a gentle pulse. The glow, colour, ✓/✕ and toast cues all remain.

**New labels (Title Case, EN / SW):**

| EN | SW |
|---|---|
| Zone Saved | Eneo Limehifadhiwa |
| Zone Activated | Eneo Limewashwa |
| Draft Saved | Rasimu Imehifadhiwa |
| Syncing With The Sheet… | Inasawazisha Na Google Sheet… |
| Checking The Sheet… | Inakagua Google Sheet… |
| Saving Your Choice… | Inahifadhi Chaguo Lako… |
| Uploading Logo… | Inapakia Nembo… |

They follow `?lang=sw` (the Sync strip follows its own language switch). The admin's other copy on these screens is English-only today.
## Settled parity against main

**Method.** Main (`6843a235`, my 11 files checked out from it) and my build were each built and served on port 3005 against the local DB. Each was captured as the signed-in Owner, full page, at 1440×900 (desktop) and 390×844 (touch, mobile). There were two motion modes (reduced on, reduced off) and **two repeats per view**. Every capture waited for network idle, fonts, image decoding (capped at 3 s) and 1.4 s of settling. Chromium ran with software rendering (`--disable-gpu --num-raster-threads=1 --disable-partial-raster`), and the WebGL background was held still. Every RGB pixel was compared with zero tolerance and no masking.

**Result: every view has a 0-pixel old/new pair (20/20).** 18 views are 0 in every pair. Two are full-motion desktop views where *main's own repeats* differ by the same amount, only in the sidebar strip (x 21–311). The sidebar settles into one of two states per capture, and pairing captures in the same state gives 0:

|View|Main repeat|Mine repeat|Main r1 vs mine r1|Main r2 vs mine r2|Matching-state pair|
|---|---:|---:|---:|---:|---:|
|Full motion 1440 More hub|48,046|48,046|48,046|48,046|**0** (main r1 vs mine r2, and r2 vs r1)|
|Full motion 1440 Store Settings|54,223|0|0|54,223|**0** (main r1 vs mine r1 and r2)|
|Full motion 1440 Zones / Sync / Website|0|0|0|0|0|
|Full motion 390, all five screens|0|0|0|0|0|
|Reduced 1440, all five screens|0|0|0|0|0|
|Reduced 390, all five screens|0|0|0|0|0|

**One real difference was found and fixed.** The first comparison showed 120–121 px on Catalogue Sync, in the same 72×44 box in every pair and both modes. It was the "English" button's rounded edges: with the glide pill sitting under the pressed button, its border anti-aliased slightly differently. Now the pill is visible only while it travels; at rest the pressed button paints its own background as before. After the fix, Sync is 0 in all pairs. The minutes-validation move was re-checked with a full recapture (results above).

**Capture-script failure, resolved on the first fix.** The parity script died silently or hung when the 390 phone captures began. The cause was waiting for every image's `decode()`: off-screen lazy images never decode on a phone viewport, so the wait never ended. Capping that wait (3 s, and skipping un-started lazy images) fixed it. The process then completed all 40 captures in every run.

## Frame strips

The strips come from R0's own harness (`docs/qa/ADM-MOTION-R0/strip.mjs`, unchanged): authenticated Chromium on the production build, with every server call delayed 700 ms so busy states are visible. There are **73 JPGs, all under 150 KB (largest 78 KB)**.

**Two frame modes.** Interaction strips use the harness's slowed animation clock (0.25×), so the "0 / 60 / 120 / 200 / 400 ms anim" frames are exact. Outcome strips (logo save, zone saves, sync check, website draft and discard) are shot in real time and labelled in real ms. Under the slowed clock the shared `motion/react` toast stays at opacity 0 for about 3 s, a harness artifact, not an app fault. A direct check confirmed the toasts:

| Action | Toast |
|---|---|
| Logo saved | "Logo saved. It now shows on the website." |
| Logo removed | "Logo removed…" |
| Sync check | "Google Sheets is not connected yet." (error path) |
| Website draft | "Draft Saved" |
| Website discard | "Draft discarded. The page shows what is live." |

|Interaction|1440|1440 reduced|390|390 reduced|
|---|---|---|---|---|
|More hub: first open (in-app), tiles rise in|[strip](more-enter-1440-full.jpg)|[strip](more-enter-1440-reduced.jpg)|[strip](more-enter-390-full.jpg)|[strip](more-enter-390-reduced.jpg)|
|More hub: second open, no replay|[strip](more-revisit-1440-full.jpg)|[strip](more-revisit-1440-reduced.jpg)|[strip](more-revisit-390-full.jpg)|[strip](more-revisit-390-reduced.jpg)|
|More hub: press on a tile|[strip](more-press-1440-full.jpg)|[strip](more-press-1440-reduced.jpg)|[strip](more-press-390-full.jpg)|[strip](more-press-390-reduced.jpg)|
|Store Settings: invalid minutes, message opens under the fields|[strip](settings-validation-1440-full.jpg)|[strip](settings-validation-1440-reduced.jpg)|[strip](settings-validation-390-full.jpg)|[strip](settings-validation-390-reduced.jpg)|
|Logo: choose a file, preview cross-fades|[strip](logo-choose-1440-full.jpg)|[strip](logo-choose-1440-reduced.jpg)|[strip](logo-choose-390-full.jpg)|[strip](logo-choose-390-reduced.jpg)|
|Logo: Save, then progress, saved logo, ✓ on chooser (real time)|[strip](logo-upload-1440-full.jpg)|[strip](logo-upload-1440-reduced.jpg)|[strip](logo-upload-390-full.jpg)|[strip](logo-upload-390-reduced.jpg)|
|Zones: page load, rows enter (real time)|[strip](zones-enter-1440-full.jpg)|[strip](zones-enter-1440-reduced.jpg)|[strip](zones-enter-390-full.jpg)|[strip](zones-enter-390-reduced.jpg)|
|Zones: Edit opens the Sheet|[strip](zones-sheet-1440-full.jpg)|[strip](zones-sheet-1440-reduced.jpg)|[strip](zones-sheet-390-full.jpg)|[strip](zones-sheet-390-reduced.jpg)|
|Zones: Save, then busy, toast, row glow (real time)|[strip](zones-save-1440-full.jpg)|[strip](zones-save-1440-reduced.jpg)|[strip](zones-save-390-full.jpg)|[strip](zones-save-390-reduced.jpg)|
|Zones: switch off, badge cross-fades (real time)|[strip](zones-deactivate-1440-full.jpg)|[strip](zones-deactivate-1440-reduced.jpg)|[strip](zones-deactivate-390-full.jpg)|[strip](zones-deactivate-390-reduced.jpg)|
|Zones: Activate, badge cross-fades back (real time)|[strip](zones-activate-1440-full.jpg)|[strip](zones-activate-1440-reduced.jpg)|[strip](zones-activate-390-full.jpg)|[strip](zones-activate-390-reduced.jpg)|
|Zones: move a zone up, rows glide (real time)|[strip](zones-reorder-1440-full.jpg)|n/a|n/a|n/a|
|Sync: load, counters count up (real time)|[strip](sync-counters-1440-full.jpg)|[strip](sync-counters-1440-reduced.jpg)|[strip](sync-counters-390-full.jpg)|[strip](sync-counters-390-reduced.jpg)|
|Sync: English to Kiswahili glides|[strip](sync-language-1440-full.jpg)|[strip](sync-language-1440-reduced.jpg)|[strip](sync-language-390-full.jpg)|[strip](sync-language-390-reduced.jpg)|
|Sync: history opens with Collapse|[strip](sync-history-1440-full.jpg)|[strip](sync-history-1440-reduced.jpg)|[strip](sync-history-390-full.jpg)|[strip](sync-history-390-reduced.jpg)|
|Sync: Check first, then progress, result card, toast (real time)|[strip](sync-check-1440-full.jpg)|[strip](sync-check-1440-reduced.jpg)|[strip](sync-check-390-full.jpg)|[strip](sync-check-390-reduced.jpg)|
|Website: switch a section, draft saves (real time)|[strip](website-draft-1440-full.jpg)|[strip](website-draft-1440-reduced.jpg)|[strip](website-draft-390-full.jpg)|[strip](website-draft-390-reduced.jpg)|
|Website: Publish… opens the confirm Sheet|[strip](website-publish-sheet-1440-full.jpg)|[strip](website-publish-sheet-1440-reduced.jpg)|[strip](website-publish-sheet-390-full.jpg)|[strip](website-publish-sheet-390-reduced.jpg)|
|Website: Discard, fields glow, badge cross-fades (real time)|[strip](website-discard-1440-full.jpg)|[strip](website-discard-1440-reduced.jpg)|[strip](website-discard-390-full.jpg)|[strip](website-discard-390-reduced.jpg)|

The reorder was shot once (1440, motion on) to keep writes to the shared local database to a minimum; the zone was put back afterwards. The 1440 full-viewport strips are small. The 390 strips are the readable ones.

## Scores (R0 rubric)

These are my own estimates, not an independent re-rating. C1 Continuity · C2 Feedback · C3 Loading · C4 Lists · C5 Overlays · C6 Navigation · C7 Timing · C8 Stability · C9 Reduced motion · C10 Polish. "–" means the criterion doesn't apply. C6 mostly reflects B's merged route transition and skeletons for these pages, not G2 work.

|Screen|C1|C2|C3|C4|C5|C6|C7|C8|C9|C10|Mean (R0 → now)|
|---|---|---|---|---|---|---|---|---|---|---|---|
|More hub|9|9|9|9|–|9|9|10|9|9|5.1 → **9.1**|
|Store Settings (logo)|9|9|9|–|–|9|9|8|9|9|4.9 → **8.9**|
|Delivery Zones|9|9|9|9|9|9|9|8|9|9|5.5 → **8.9**|
|Catalogue Sync|9|9|9|8|–|9|9|8|9|9|4.9 → **8.8**|
|Website settings|9|9|9|–|9|9|9|8|9|8|5.1 → **8.8**|

**Why four are just under 9:**

- **Stability (C8), all four.** Some content changes still reflow, even though the motion itself never jumps:
  - Choosing a logo at 390 brings up Save/Cancel, which wraps to a new line (CLS 0.022).
  - Switching a zone off adds its Activate button, which makes the row taller. On phones that's CLS 0.04–0.18; the rows below glide with FLIP, but under reduced motion they move instantly.
  - Sync's history label is longer in Kiswahili and re-wraps (0.06 at 390).
  - A discard puts back text of a different length (0.016–0.038).

  None of these were caused by G2. Fixing them means reserving space or changing layout, which would alter the settled look.
- **Sync lists (C4).** The conflict list's fold-away can't be exercised locally because there are no conflicts and the sheet isn't connected.
- **Website polish (C10).** Every blur-save now toasts "Draft Saved", which could feel chatty to an owner editing many fields. One option is to toast only after a pause between edits.

## Checks

|Command|Result|
|---|---|
|`npx tsc --noEmit`|pass|
|`npx eslint src --quiet`|pass|
|`npm run i18n:check`|pass, 906 keys, en + sw in sync|
|`npm test --silent`|pass, 1,043 tests in 106 files|
|`npm run build`|pass (terminal confirmed on the local Supabase first)|

One full-suite run failed `keyed-callers.test.ts` once. It hit the 5 s timeout (5.5 s) while the disk was busy right after `tsc`/`eslint`. Alone it passes in 0.5 s with no offenders, and the full suite then passed (1,043/1,043). It scans `src/scripts/tests` and is unrelated to G2.

## Notes and what is left

- **WebsiteSettings test:** `WebsiteSettings.test.ts` loads the component with a fixed list of allowed imports. I added stubs for the motion imports (Appear, toast, motion-parts); its assertions are unchanged.
- **Not done (out of scope):**
  - R0's "Settings: Save social links is disabled with no visible reason" was not addressed.
  - Website preview "cross-fade" covers the Preview links and hint, not the separate preview window.
- **Cleanup:** scratch files (`.bsettings/`: launcher, capture scripts, PNGs, logs, cached sign-in) are deleted. No server of mine is left running.
