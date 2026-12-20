# Admin Panel: Smooth & Animated (Plan)

Goal: make the admin feel like the storefront. Every action flows, nothing just pops in, and it stays fast and easy for staff. The charcoal admin design stays as it is; this adds movement and feedback, not a new look.

## 1. What makes the storefront feel smooth
- **Things slide in from an edge and slide back out.** The cart drawer, the Filter & Sort sheet and the search sheet all do this, the background dims behind them, and on phones you can swipe them closed.
- **Changes start where you tapped.** Add turns into a quantity stepper, a small "Added To Cart · View" note appears just above the bottom bar, and the cart count bumps.
- **Loading looks like the result.** Grey placeholder shapes sit where cards will be, then fade into the real thing. "Show More" adds cards below instead of jumping the page.
- **Selections glide.** The highlight under a selected option slides across (the Rubber Segment and Glide Select pieces), and carousels and step indicators move with your progress.
- **Short and consistent.** Most moves take 0.15–0.35 seconds with the same motion curve: quick start, soft landing.
- **Never in the way.** The action is already done when you tap; the animation only explains what happened. For anyone who turns motion off on their device, moves become quick fades, but you can still tell what changed.

## 2. How the admin behaves today
From the code (the screen-by-screen walk-through will add evidence and scores):
- **Already smooth:**
  - The sidebar widens and narrows.
  - The menu's branches unfold with a drawn connecting line.
  - Each page fades in (0.18 s).
  - Dialogs rise in and fall away.
  - Error notices fade in.
- **Likely pops:**
  - list rows when you change a filter, tab, search or page
  - status changes on an order
  - "Saved" and error messages in most forms
  - photo and price-file uploads finishing
  - dashboard numbers and charts
  - the range picker
  - expanding panels
  - loaders being replaced by content
- **One rule is too blunt.** When a device asks for less motion, the admin currently switches off *every* transition. That includes the gentle colour changes that show what you've selected, so those users lose cues as well as movement.
- **The pieces already exist.** The admin already has the `motion` animation library (version 14.14) the storefront uses for its sliding panels; nothing new needs installing.

**Walk-through result (Design Critic, done):** the **whole admin scores 5.1 / 10**. Report: `docs/qa/ADM-MOTION-R0/REPORT.md`. It has 134 timed screenshot strips and a test script that can be re-run.

| Weakest screens | Score |
|---|---|
| Website Journey | 3.7 |
| Order Issues | 3.9 |
| Cost Prices | 4.2 |
| Order detail | 4.8 |
| Phone/tablet nav, Product editor, Store Settings, Catalogue Sync | 4.9 each |
| Everything else | 5.0–5.7 |

**What's wrong, in plain terms:**
- Page changes flash blank.
- List rows vanish instantly when you filter.
- An order's status change isn't shown moving; the page just updates 1–4 s later.
- Buttons lose keyboard focus after saving.
- Charts redraw from scratch when you change the date range.
- The less-motion rule also removes hover and colour cues.

**What already works (keep it):**
- the filter panel and the Glide Select dropdown
- the branched menu's unfold and line drawing
- dialogs opening and closing
- the list entrance animation
- the dashboard's placeholder shapes and figures counting up on first load
- spinners that keep button sizes steady

**Shared pieces we must reuse, not copy:** `ui/AnimatedList`, `NavigationFeedback`, `RubberSegment` and `GlideSelect` are used by the storefront too. Any change to them must be something a screen opts into, so the storefront stays exactly as it is.

**Database warning found during the walk-through:**
- **The problem:** this project's Vault puts the *live* Supabase address into every terminal.
- **What workers must do:** before building, confirm the address is the local one (`127.0.0.1:54321`), and switch to the local one if not.
- **How it's covered:** every admin task includes this check, and the two busy workers who might write data were interrupted and told.
- **What actually reached production:** only anonymous visit-tracking rows in `web_events` (no orders, no personal data). That table gets emptied before launch.
- **Standard step from now on:** every worker runs `. ./scripts/dev/Use-LocalSupabase.ps1` first. It must print `http://127.0.0.1:54321`.
- **Secrets leak (2026-12-20):** a Lead test command printed the hosted Supabase secret key and the personal access token into the terminal. The owner has been asked to replace both (steps given in chat).

## 3. Motion rules for the admin
These are drafted now and will be confirmed against the walk-through:
1. **Nothing just appears or vanishes.** Things fade in with a small move (6–12 px) and leave a little faster than they arrived.
2. **Things come from where they belong.** Menus drop from their button, panels slide from the screen edge, new rows grow in where they're added, and removed rows fold away.
3. **Every button answers.** It shows a press, then a spinner inside the button at the same size, then a brief tick when saved (about 0.6 s, then back). If saving fails, the button shows a clear error, a message explains it, and what you typed stays.
4. **Loading looks like the page it becomes.** Placeholders in the page's shape cross-fade into the content, and nothing jumps.
5. **Numbers and charts move to their new value.** Dashboard figures, totals and counts count to the new number in about 0.4 s. Charts draw in once.
6. **One timing set everywhere:**
   - quick, 0.12 s: hover and press
   - normal, 0.2 s: fades and dropdowns
   - slow, 0.3 s: panels and expanding sections
   - the storefront's soft-landing curve for everything
7. **Staff never wait.** Animations run after the work is done, a second click cuts the animation short, and long lists only animate the first dozen rows.
8. **Less motion stays clear.** When a device asks for less motion, moves become instant or quick fades, but highlights and colour changes still show what changed.
9. **Phones get sheets.** Admin dialogs slide up from the bottom on phones, like the storefront's Filter & Sort.

## 4. Build areas
**A goes first**, because everyone else builds on it. Then B–G run in parallel, one worker each, using the walk-through's list of what pops on each screen. **The look must not change:** once animations finish, every screen has to match the current admin pixel for pixel.

| Area | What it covers | Worker | Status |
|---|---|---|---|
| A0. Timing settings (contract) | Shared durations and motion curves in `src/app/(admin)/admin/admin-motion.css`, a matching code file `src/components/admin/motion/tokens.ts`, and a test that keeps the two in step | Lead | **done** (`08482ec6`) |
| A1. Layout & navigation pieces | Expanding section, loading-to-content fade, appear/disappear for messages and dropdowns, the gliding tab highlight, page-to-page transitions, the existing sidebar, menu and dialog motion moved onto the shared timings, and the gentler less-motion rule. Tried out on the Orders tabs and list loading. | Accessibility & Performance | **merged**. Settled screens pixel-identical 10/10; 20 timed screenshot strips. Report: `docs/qa/ADM-MOTION-A1/REPORT.md` |
| A2. Feedback & data pieces | Button press→working→done/failed, smoother "Saved" badges and switches, swipe-down to close sheets on phones, animated lists, save messages ("toasts"), counting numbers, charts drawing in. Tried out on the dashboard figures and Shop Settings save. | Frontend | **merged** (`89a44848`). Reuses the existing list and count-up pieces with opt-in options, so the storefront is unchanged. Buttons keep keyboard focus. Phone sheets slide below 820 px. 1,041 tests pass. **Follow-up merged:**
- The 2–66 px differences were the browser drawing edges differently between captures. They also vary between two captures of the same version, and with exact rendering on, all 10 screens match at 0 px.
- A real save, a server rejection and Try Again all work, input is kept, focus returns, and settings were restored.
- An accidental `.a2/` scratch folder (1,130 files) was removed. Worker scratch folders are now in `.gitignore`. Report: `docs/qa/ADM-MOTION-A2/REPORT.md` |
| B. Shell & navigation | Page changes never flash blank: the old page stays, then the new page's placeholder fades in. Sidebar labels fade before the width changes. The phone menu slides from the edge. The bottom-nav and side-rail highlight glides. Back restores scroll without replaying entrances. Also the loading, error and "not found" screens. | Accessibility & Performance | **built**. Worker's own scores: desktop shell 5.3→9.0, phone/tablet nav 4.9→9.1, loading/error/404 5.1→9.0. Settled screens 0 px (repeats). Back restores scroll and focus. Merge clashed with A2 in `AdminShell.tsx`, so it is reconciling. Report: `docs/qa/ADM-MOTION-B/REPORT.md` |
| D. Orders flow | A status change visibly fills the step bar, cross-fades the badge and swaps the "next step" label, with the save message only after the server agrees. Resolving an issue folds the row away and offers Undo. Staff notes and the amend sheet. | QA | **merged.** Worker's own scores: Order detail 4.8→9.1, Order Issues 3.9→9.0. The step bar updates before the success message in 4/4 setups. Settled screens 0 px on repeat. 8 local demo orders stay advanced and 1 issue stays resolved (local only; there's no supported way to undo). Report: `docs/qa/ADM-MOTION-D/REPORT.md` |
| E. Lists & toolbar | Search, filters and paging fold rows out and slide the rest into place, the result count counts, and the toolbar panel becomes a sheet on phones. Covers Orders, Products, Inventory, Media, Customers, Staff and Activity lists (Zones moved to G2). | Design Critic | **building** |
| F. Dashboard & analytics | Changing the date range keeps cards on screen and counts numbers to the new value; charts reshape instead of redrawing; a placeholder per card; Website Journey switches views without reloading the whole page (worst screen, 3.7). | Backend | **merged.** Worker's own scores: Overview 5.1→8.7, Reports 5.1→8.5, Journey 3.7→8.3. Kept under 9 because of an **existing navigation stall**: page changes sometimes never finish, in the old version too. Settled screens 0 px; CLS ≤ 0.0006. Report: `docs/qa/ADM-MOTION-F/REPORT.md` |
| NAV-STALL | Reproduce, find and fix the cause of admin page changes that sometimes hang | Backend | **investigating**. Report: `docs/qa/ADM-NAV-STALL/REPORT.md` |
| G1. Product forms | Product editor (save states, photo preview fading in with progress, expanding sections), Cost Prices upload and editor (4.2) | Frontend | **merged.** Worker's own scores: Product editor 4.9→9.0, Cost Prices 4.2→9.0. Settled screens 0 px (repeats). Real saves tested and demo values restored. **Known gap:** with less motion on a phone, controls jump into place when the "missing photo" badge disappears after an upload. Report: `docs/qa/ADM-MOTION-G1/REPORT.md` |
| G2. Settings | Store Settings and logo, Delivery Zones, Catalogue Sync (language switch glides), Website settings, More hub | SEO Researcher | queued (after mobile R2-POLISH) |
| G3. Sign-in screens | Sign in, forgot password, set password, setup: the card enters, button feedback, and space kept for error messages so nothing shifts | Content | queued (after mobile R2-FLOW) |

## 5. How we'll test and rate it
- **Before:** the walk-through gives every screen a score out of 10 on ten points: continuity, feedback, loading, lists, overlays, navigation, timing, stability, less-motion and polish.
- **After the build:** a different worker re-scores every screen the same way. Each interaction is proven with timed screenshot strips, because a single screenshot can't show motion.
- **Target:** every screen **9 or above**. Anything lower goes into Round 2, the same loop we're running on the mobile shop.
- **Hard checks:**
  - nothing on the page jumps
  - buttons take no longer to finish their work
  - it stays smooth on a slow phone (tested with the processor slowed 4×)
  - with less motion turned on, everything still makes sense
  - all automated tests still pass

## 6. Guardrails
- **The look doesn't change.** It keeps the same dark navy/charcoal colours, fonts, layout and wording. Only movement and feedback are added.
- **No behaviour changes.** No admin data, permissions or business rules change. The customer site isn't touched.
- **Smooth on any phone.** Only position and fade are animated, plus height for expanding sections. That keeps it smooth on cheap phones.
- **No new libraries.** We use the `motion` and `gsap` libraries already in the project.
- **No fake waiting.** There are no artificial delays, and motion never blocks a finished action.
- **Less-motion settings are respected.** If a device asks for less motion, the admin moves less but stays clear.
- **New labels in both languages.** Any new labels are Title Case, in English and Swahili.

## 6b. Overview redesign (owner: "I find this overwhelming", 2026-12-20)
- **Mockup:** `docs/mockups/admin-overview/calm.html`, in the real admin colours.
- **What's there today:** about 11 blocks, all at the same weight. There are 6 equal status pills, 5 figure cards of uneven height, a definitions and tracking line, a chart, a pipeline, best sellers, stock watch, deliveries, zones, payments and health.
- **The proposal:**
  - a one-line summary under the greeting
  - **Needs Your Attention**, a short ranked list where each item has one button
  - in-progress items as one quiet line
  - **3 numbers** of the same shape
  - **1 chart**
  - Best Sellers and Running Low side by side
  - everything else (website visits, conversion, deliveries by area, payments, system health, definitions) moved to **Reports**
  - the date range becomes one dropdown, and the Management menu group is folded by default
- **Status:** waiting for the owner's OK. Overview motion (area F) reuses the moving numbers and charts in the new layout.

## 7. Decisions (you said "build", 2026-12-20)
- **Calm and quick**, with a few nice moments: dashboard numbers counting up, an order visibly moving to its next status.
- **New orders appearing live** in the Orders list comes after this round, as its own small feature.
- **Phone dialogs slide up from the bottom.** The admin's dialog already does this; A2 adds swipe-down to close.

## 8. Original questions (answered above)
1. **How lively?** I recommend **calm and quick** for a work tool, similar to Linear or Stripe's dashboard, with a few nice moments: dashboard numbers counting up, and an order visibly moving to its next status. The other option is livelier and bouncier, like the storefront. Your call.
2. **New orders arriving live:** should a new order slide into the Orders list by itself, without refreshing? That needs a small live-update feature, beyond just animation. I suggest doing it after this round.
3. **Phone admin:** should dialogs become slide-up sheets on phones, like the shop's Filter & Sort? I recommend yes.
