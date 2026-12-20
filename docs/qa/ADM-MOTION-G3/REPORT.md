# ADM-MOTION G3: Sign in, forgot password, set password and setup

20 December 2026 · Local staff admin · [Motion plan](../../plans/ADMIN-MOTION-PLAN.md) · [Baseline audit](../ADM-MOTION-R0/REPORT.md)

**All four sign-in screens animate, and settled screens match main exactly.** Each of the 48 settled views (12 screen states × 1440×900 / 390×844 × motion on / reduced) has a 0-pixel old/new pair. The only leftover is a 3-pixel flicker on the tilted logo watermark, which main shows on itself at the same rate (see parity). Errors no longer move the form: a wrong password went from a layout shift of 0.038 / 0.108 to **0**. There are 66 frame strips (44 for G3, 22 for main). All five checks pass. My own R0-rubric estimates are **Sign in / forgot password / setup 9.0** and **Set password 8.3**, against R0's 5.6 for the whole group. No push or deploy.

- **Base:** merged `setup/granular-workspace-2026-12-09` twice, with no conflicts: `6843a235` (B shell, E lists) as `f0161e47`, then `a2344432` as `49333b4c`. "Main" for parity is `a2344432`. The only source differences from it are my 9 G3 files (581 lines added, 280 removed). Main has since moved to `329c4dd0`. That change touches none of the G3 files; it changes only `motion/CountTo.tsx`, which G3 does not use.
- **Environment:** `. ./scripts/dev/Use-LocalSupabase.ps1` reported `http://127.0.0.1:54321`, and was re-run after each terminal restart. My launcher refused to start unless the URL was the local one and the hosted access token was cleared. Production `next start -p 3007` was used. Main and G3 were built one after the other in this copy, and only my own server was stopped, by its recorded PID.
- **Local writes, all restored:**
  - In each strip run, the disposable `proof.manager@example.test` account set a temporary password and then got its own back. The log shows "password restored" 6 times: G3 ×4, main ×2.
  - There were deliberate wrong-password sign-ins.
  - Forgot-password requests used only made-up addresses with no account, so nothing was sent. `a@b` is refused by the app before it reaches Supabase.
  - There were no orders, emails or Owner changes. The Owner already exists, so the claim form can't be submitted locally (see below).

## What changed, per screen

Everything reuses the shared pieces (Appear, the Button-style busy / done / failed states, `FeedbackContext` copy, the `--admin-*` tokens). Only opacity and transform animate, plus the height of the state area when one state replaces another. A new module, `sign-in/AuthMotion.tsx` (with additions to `auth.css`), holds the sign-in pieces. I did not edit `motion/*`, `admin.css`, `AdminShell.tsx`, the storefront or any shared component.

**Shared by all four screens**
- **Card entrance:** fade plus an 8 px rise, 300 ms, ease-out token. Before, it was 500 ms on sign in, forgot and set password, and setup had none. Setup's panel now enters the same way.
- **Moving between sign-in screens** ("Forgot password?", "Back to sign in"): a single 200 ms cross-fade using the browser's View Transitions. The old card stays on screen until the new one has rendered, so the full-page workspace loader no longer flashes between them. The arriving card doesn't run its entrance a second time. If the server takes longer than 1.5 s, or the browser has no View Transitions, the normal loader and entrance run instead.
- **Submit button:**
  - While busy, it keeps the existing spinner, its size and keyboard focus.
  - Afterwards it shows **✓** (done), or **✕ with a red ring** (failed), for 600 ms before returning to its label.
  - Screen readers hear the shared "done" / "failed" wording.
- **Errors take the place of text already on screen.** They share one grid cell with it, so nothing above or below moves:
  - Sign in: under the button, in place of the "Need access?" help.
  - Forgot password: in the subtitle line.
  - Set password: between the two boxes, in place of the length hint.
  - Setup: under the name box, in place of its hint.

  The error rises in over 200 ms while the old text fades out over 160 ms. Typing again brings the old text back. Focus goes to the box that needs typing:
  - the password box, or the email box when the message is about the email
  - the email box on forgot password
  - the box that is wrong on set password

  On main, focus went to the error note on sign in and to the button on set password.
- **State swaps cross-fade:**
  - the forgot-password form ↔ "check your email"
  - "Checking your link…" → the set-password form (or "link not valid") → "Saved"
  - the setup form → "Done"

  The state area glides to its new height (300 ms), so the card re-centres smoothly and the "Back to sign in" link below it moves with it. Once the old state has gone, the card settles at exactly its usual size.

**1. Sign in** (`SignInForm`, `AuthPanel`): the card entrance, the cross-fade to forgot password, ✕ plus the in-place error on a wrong password, and the email kept. On success the server redirects straight away, so the card hands over to the workspace skeleton from B (merged) about 250 ms after the press. There is deliberately no ✓ on success: showing one would mean holding the redirect back, and the plan rules out fake waiting.

**2. Forgot password** (`ForgotPasswordForm`, `page.tsx`): the error goes in the subtitle line, ✓ shows as the form gives way to "check your email", and focus moves to the message. "Use another email" glides back to the form at its usual size with focus in the email box (checked in all four modes).

**3. Set password** (`SetPasswordForm`): "Checking your link…" cross-fades into the form or the "not valid" note, errors replace the hint, ✕ shows on a refused save, and ✓ plus "Saved. Taking you to the dashboard…" show before the existing full reload.

**4. Setup** (`setup/page.tsx`, `ClaimOwnerForm`): the panel enters. The claim form has the same error slot, ✓/✕ and the form → "Done" cross-fade. The claim can't be exercised locally, because an Owner already exists and resetting one is out of bounds. Only its "Already set up" state was captured.

**Less motion:**
- No rise, scale or glide.
- The card fades in over 120 ms, and errors and ✓/✕ fade.
- Screen switches cross-fade over 120 ms.
- The state area changes height at once, as on main.
- The colour, ✓/✕, red ring and error text all remain.

**New labels:** none. The only new words are the screen-reader "done" / "failed", reused from A2's `FeedbackContext`.

## Settled parity against main

**Method:**
- **Builds:** Main (`a2344432`) and G3 (`8d0ae60a`) were each built and served on port 3007 against the local DB.
- **Screen states:** 12 per size and mode, full page:
  - signed out: sign in, forgot, forgot with `?problem=link`, set password with no session, and setup
  - **arrived by link:** sign in → forgot → sign in, settled
  - **forgot → "check your email" → "Use another email"**, both settled
  - signed in: "You are signed in", set password, and setup
- **Modes:** 1440×900, and 390×844 with touch and mobile; reduced motion on and off; **two full passes per build**.
- **Capture:** each capture waited for network idle, fonts and 2 s of settling. Focus was blurred and the pointer parked. The WebGL background was hidden on both builds.
- **Rendering:** Chromium used `--disable-gpu --num-raster-threads=1 --disable-partial-raster`.
- **Comparison:** every RGB pixel was compared with zero tolerance and no masking.

Scripts: [parity.mjs](parity.mjs), [compare.mjs](compare.mjs). Numbers: [parity.json](parity.json).

| Pair | Views | Differing pixels |
|---|---:|---:|
| Main pass 1 vs main pass 2 | 48 | 0 |
| G3 pass 1 vs G3 pass 2 | 48 | 0 |
| Main pass 1 vs G3 pass 1 | 48 | 3 (1440, motion on, "You are signed in", watermark) |
| Main pass 2 vs G3 pass 2 | 48 | 3 (the same 3 px) |

**The 3 pixels are main's own flicker.** They sit on the edge of the brand panel's tilted, 9%-opacity logo watermark (x 326–522, y 324–492). G3 doesn't touch the watermark. I loaded that screen 12 more times on each build and compared each load with main's two parity captures:
- **main** was off by the same 3 px in 2 of 12 loads
- **G3** was off by the same 3 px in 2 of 8 loads

Pairing captures in the same state gives 0, so every one of the 48 views has a 0-pixel pair. In earlier G3 runs the same flicker landed on other screens' watermarks.

**Found and fixed while getting to 0** (each fix is in the commits listed at the end):
1. **Setup and the reduced-motion card were drawn on a different layer.** Main has no entrance there, but mine held its end state (`both`). The text looked the same, yet edge smoothing differed: 68k px on setup and about 420k px on reduced cards. Fixed with `backwards`, so the finished fade lets go. The normal-motion card keeps `both`, as main does.
2. **A card arrived by link had no held animation,** while main's card holds its entrance, which gave about 420k px of smoothing difference. Fixed with a still "hold" animation (nothing moves) on a cross-faded card.
3. **The card stayed tall after "Use another email"** (554 px instead of 490), and on the swap the "Back to sign in" link jumped 64 px (desktop) or 128 px (phone) inside the card. The first version glided the card with a transform. The state area now glides its own height instead (measurements below).
4. **The height glide's last sub-pixel step was sometimes not repainted.** This gave 7,341 px of 1 px edge offsets on set password (desktop, motion on) in 2 of 6 and 2 of 8 loads, even though every position matched to a thousandth of a pixel. Isolating it:

   | Variant (10 loads each) | Loads matching main |
   |---|---:|
   | Glide off | 10/10 |
   | Fades off, glide on | 1/10 |
   | Near-instant (1 ms) card entrance | 7/10 |
   | Card layer refreshed after the glide | 5/10 |
   | No clip during the glide | 4/10 |
   | Repaint after the glide (visibility toggled in one task) | 10/10 |
   | **Own layer only while gliding (shipped; also 10/10 on the final build)** | **10/10** |

   The repaint toggle also worked, but it could in principle disturb focus or screen readers, so the layer approach shipped.

5. **A real bug:** after "Use another email", the button kept showing ✓ instead of "Email me a link" (674–691 px in all four modes). The ✓ is now held only while the form leaves.

## Frame strips

These come from R0's harness ([strip.mjs](../ADM-MOTION-R0/strip.mjs), unchanged), driven by [strips.mjs](strips.mjs). Strips are recorded on the production build at 0, 60, 120, 200 and 400 ms of animation time under a 0.25× animation clock, then once settled. The two flows that end in a redirect add an 800 ms frame. Labels show measured real time too. The server wasn't slowed, so busy states are brief. There are **66 JPGs, all under 150 KB (largest 66 KB)**. G3 has 11 interactions × 4 modes. Main has the same 11 in both sizes with motion on; main's reduced mode differs from its normal mode only by having no entrance. The 1440 strips show the whole viewport; the 390 strips, and the cropped "card" strips, are the readable ones. Per-strip numbers are in [strips/results.json](strips/results.json) and [strips-main/results.json](strips-main/results.json).

|Interaction|1440|1440 reduced|390|390 reduced|Main 1440|Main 390|
|---|---|---|---|---|---|---|
|Sign in: first load, card enters|[strip](strips/1440-normal-a1-load.jpg)|[strip](strips/1440-reduced-a1-load.jpg)|[strip](strips/390-normal-a1-load.jpg)|[strip](strips/390-reduced-a1-load.jpg)|[strip](strips-main/1440-normal-a1-load.jpg)|[strip](strips-main/390-normal-a1-load.jpg)|
|Sign in → forgot password, cross-fade|[strip](strips/1440-normal-a2-to-forgot.jpg)|[strip](strips/1440-reduced-a2-to-forgot.jpg)|[strip](strips/390-normal-a2-to-forgot.jpg)|[strip](strips/390-reduced-a2-to-forgot.jpg)|[strip](strips-main/1440-normal-a2-to-forgot.jpg)|[strip](strips-main/390-normal-a2-to-forgot.jpg)|
|Forgot password → sign in, cross-fade|[strip](strips/1440-normal-a3-to-sign-in.jpg)|[strip](strips/1440-reduced-a3-to-sign-in.jpg)|[strip](strips/390-normal-a3-to-sign-in.jpg)|[strip](strips/390-reduced-a3-to-sign-in.jpg)|[strip](strips-main/1440-normal-a3-to-sign-in.jpg)|[strip](strips-main/390-normal-a3-to-sign-in.jpg)|
|Wrong password: ✕, error in place, focus (card)|[strip](strips/1440-normal-a4-failed.jpg)|[strip](strips/1440-reduced-a4-failed.jpg)|[strip](strips/390-normal-a4-failed.jpg)|[strip](strips/390-reduced-a4-failed.jpg)|[strip](strips-main/1440-normal-a4-failed.jpg)|[strip](strips-main/390-normal-a4-failed.jpg)|
|Setup ("Already set up"): panel enters|[strip](strips/1440-normal-a5-setup.jpg)|[strip](strips/1440-reduced-a5-setup.jpg)|[strip](strips/390-normal-a5-setup.jpg)|[strip](strips/390-reduced-a5-setup.jpg)|[strip](strips-main/1440-normal-a5-setup.jpg)|[strip](strips-main/390-normal-a5-setup.jpg)|
|Forgot password → "check your email" (card)|[strip](strips/1440-normal-a6-forgot-sent.jpg)|[strip](strips/1440-reduced-a6-forgot-sent.jpg)|[strip](strips/390-normal-a6-forgot-sent.jpg)|[strip](strips/390-reduced-a6-forgot-sent.jpg)|[strip](strips-main/1440-normal-a6-forgot-sent.jpg)|[strip](strips-main/390-normal-a6-forgot-sent.jpg)|
|Forgot password: address refused, error in subtitle (card)|[strip](strips/1440-normal-a8-forgot-invalid.jpg)|[strip](strips/1440-reduced-a8-forgot-invalid.jpg)|[strip](strips/390-normal-a8-forgot-invalid.jpg)|[strip](strips/390-reduced-a8-forgot-invalid.jpg)|[strip](strips-main/1440-normal-a8-forgot-invalid.jpg)|[strip](strips-main/390-normal-a8-forgot-invalid.jpg)|
|Sign in succeeds → workspace (real speed network)|[strip](strips/1440-normal-a7-success.jpg)|[strip](strips/1440-reduced-a7-success.jpg)|[strip](strips/390-normal-a7-success.jpg)|[strip](strips/390-reduced-a7-success.jpg)|[strip](strips-main/1440-normal-a7-success.jpg)|[strip](strips-main/390-normal-a7-success.jpg)|
|Set password load: checking → form|[strip](strips/1440-normal-b1-set-load.jpg)|[strip](strips/1440-reduced-b1-set-load.jpg)|[strip](strips/390-normal-b1-set-load.jpg)|[strip](strips/390-reduced-b1-set-load.jpg)|[strip](strips-main/1440-normal-b1-set-load.jpg)|[strip](strips-main/390-normal-b1-set-load.jpg)|
|Set password: too short, ✕, error in place (card)|[strip](strips/1440-normal-b2-set-invalid.jpg)|[strip](strips/1440-reduced-b2-set-invalid.jpg)|[strip](strips/390-normal-b2-set-invalid.jpg)|[strip](strips/390-reduced-b2-set-invalid.jpg)|[strip](strips-main/1440-normal-b2-set-invalid.jpg)|[strip](strips-main/390-normal-b2-set-invalid.jpg)|
|Set password: ✓, "Saved", dashboard|[strip](strips/1440-normal-b3-set-saved.jpg)|[strip](strips/1440-reduced-b3-set-saved.jpg)|[strip](strips/390-normal-b3-set-saved.jpg)|[strip](strips/390-reduced-b3-set-saved.jpg)|[strip](strips-main/1440-normal-b3-set-saved.jpg)|[strip](strips-main/390-normal-b3-set-saved.jpg)|

**Layout shift (CLS) measured by the recorder, main → G3.** "No input" excludes shifts within 500 ms of a press, as the CLS standard does.

| Interaction | 1440 main → G3 | 390 main → G3 | G3 reduced 1440 / 390 | G3 focus afterwards |
|---|---|---|---|---|
| Wrong password | 0.0384 → **0** | 0.1077 → **0** | 0 / 0 | password box (main: the error note) |
| Forgot: address refused | 0.0322 → **0** | 0.0789 → **0** | 0 / 0 | email box (main: page) |
| Set password: too short | 0.0399 → **0** | 0.0358 → **0** | 0 / 0 | password box (main: the button) |
| Forgot → "check your email" | 0.0149 → 0.0006 | 0.0758 → 0.0740 | 0.0297 / 0.1512 | the message (main: page) |
| Set password load | 0.1095 → 0.0714 | 0.2222 → 0.1645 | 0.1095 / 0.2222 | page |
| Every other strip | ≤ 0.0004 | ≤ 0.0025 | ≤ 0.0025 | |

All the "check your email" shifts are input-led (no-input CLS is 0 in every mode).

**What people actually see in a swap** ([track.mjs](track.mjs) records, every frame, the card's on-screen top with transforms included, plus the "Back to sign in" link). The figure is the largest movement in any single frame, desktop / phone. Results: [motion-track.json](motion-track.json); first version (card glide): [motion-track-card-glide.json](motion-track-card-glide.json).

| Swap | Card | "Back to sign in" link | Card height | First version (card glide) |
|---|---|---|---|---|
| Form → "check your email" | 7 / 15 px | 7 / 15 px | 490 → 554 (desktop) | link jumped 64 / 128 px |
| "Use another email" → form | 7 / 15 px | 7 / 15 px | back to 490 / 578 | stayed at 554 / 705 |
| "Checking your link…" → form | 29 / 43 px, easing out over 300 ms | – | 465 → 670 | similar |
| Any swap, reduced motion | one step (32 / 64 px; 102 / 184 px on set password) | same | same | same as main |

## Scores (R0 rubric)

These are my own estimates, not an independent re-rating. C1 Continuity · C2 Feedback · C3 Loading · C4 Lists · C5 Overlays · C6 Navigation · C7 Timing · C8 Stability · C9 Reduced motion · C10 Polish. "–" means the criterion doesn't apply. R0 scored the four screens as one row: 6 6 6 – – 4 5 6 6 6 = **5.6**.

|Screen|C1|C2|C3|C4|C5|C6|C7|C8|C9|C10|Mean (R0 → now)|
|---|---|---|---|---|---|---|---|---|---|---|---|
|Sign in, forgot password, setup|9|9|9|–|–|9|9|9|9|9|5.6 → **9.0**|
|Set password|9|9|7|–|–|8|9|7|9|8|5.6 → **8.3**|

**Why set password is under 9:**
- **Loading (C3) and stability (C8):** "Checking your link…" is a single line, and the form that replaces it is much taller (465 → 670 px desktop, 384 → 756 px phone). The glide keeps it smooth, but the card still grows and re-centres. The CLS of 0.07–0.22 is not input-led, and with reduced motion it happens in one step, as it did on main.
  - **The fix I'd suggest:** a placeholder shaped like the form. "Checking your link…" would sit inside the note box, with the two boxes and the button shown disabled. The state area can now shrink back smoothly, so a "link not valid" result would still settle at main's size. I left it out because it changes what the checking state looks like, not just how it moves. It needs the lead's OK.
- **Navigation (C6):** people arrive from an email link, which is a full page load, so only the entrance applies.
- **Polish (C10):** the ✓ on "Save password" is followed by a 600 ms note and then a full reload. That reload is required (see the comment in the file), so the hand-over can't be a cross-fade.

## Checks

All on the final code (`8d0ae60a`), with the terminal confirmed on the local Supabase first.

|Command|Result|
|---|---|
|`npx tsc --noEmit`|pass|
|`npx eslint src --quiet`|pass|
|`npm run i18n:check`|pass, 906 keys, en + sw in sync|
|`npm test --silent`|pass, 1,043 tests in 106 files|
|`npm run build`|pass (the existing PdpAddBar and PhotoZoom warnings only)|

## Notes and what is left

- **Commits:**
  - `034a38ff` G3 motion
  - `f0161e47` and `49333b4c` merges of main
  - `1178a6d4` settled layers match main
  - `17775923` height glide and repaint
  - `8d0ae60a` button label after "Use another email"
  - then this report
- **Not done:**
  - the form-shaped placeholder for set password (above)
  - a ✓ on successful sign-in (it would delay the redirect)
  - the setup claim itself, which can't run while an Owner exists
- **Rendering findings worth knowing for other cards:**
  - A finished entrance held with `both` keeps a card on its own layer, and that changes text edge smoothing. Match whatever main does there.
  - Animating a height through fractional values can leave the last sub-pixel step unpainted. A layer only for the duration of the glide fixes it.
- **Cleanup:** the scratch folder `tmp/g3` (builds' captures, probes, logs) is deleted. No server of mine is left running.
