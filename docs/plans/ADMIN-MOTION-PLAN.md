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

**Screen-by-screen walk-through:** Design Critic is going through every admin screen at desktop, tablet and phone sizes. It records what animates and what pops, with timed screenshot strips as proof, and scores each screen 0–10. Report: `docs/qa/ADM-MOTION-R0/REPORT.md`.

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
| A1. Layout & navigation pieces | Expanding section, loading-to-content fade, appear/disappear for messages and dropdowns, the gliding tab highlight, page-to-page transitions, the existing sidebar, menu and dialog motion moved onto the shared timings, and the gentler less-motion rule. Tried out on the Orders tabs and list loading. | Accessibility & Performance | **building** |
| A2. Feedback & data pieces | Button press→working→done/failed, smoother "Saved" badges and switches, swipe-down to close sheets on phones, animated lists, save messages ("toasts"), counting numbers, charts drawing in. Tried out on the dashboard figures and Shop Settings save. | Frontend | **building** |
| B. Shell & navigation | Page-to-page transitions, sidebar, branched menu, phone admin menu, page loaders fading into content, the "not found" and error screens | | |
| C. Overview dashboard | Figures count up, charts draw in, the range picker glides, plus the daily ribbon, queue preview and best sellers | | |
| D. Orders | Tabs, filters and search animate the list and its count; status changes move the order along visibly; the amend sheet, staff notes and issue resolving | | |
| E. Products & inventory | Product list filters, save feedback in the product editor, photo upload progress, the cost-price upload and editor, the inventory list | | |
| F. Customers & settings | Customers, staff, delivery zones, shop settings and logo, website settings, catalogue sync, media, activity, analytics | | |
| G. Sign-in screens | Sign in, forgot password, set password and first-time setup: entrances, button feedback, error messages | | |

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

## 7. Decisions (you said "build", 2026-12-20)
- **Calm and quick**, with a few nice moments: dashboard numbers counting up, an order visibly moving to its next status.
- **New orders appearing live** in the Orders list comes after this round, as its own small feature.
- **Phone dialogs slide up from the bottom.** The admin's dialog already does this; A2 adds swipe-down to close.

## 8. Original questions (answered above)
1. **How lively?** I recommend **calm and quick** for a work tool, similar to Linear or Stripe's dashboard, with a few nice moments: dashboard numbers counting up, and an order visibly moving to its next status. The other option is livelier and bouncier, like the storefront. Your call.
2. **New orders arriving live:** should a new order slide into the Orders list by itself, without refreshing? That needs a small live-update feature, beyond just animation. I suggest doing it after this round.
3. **Phone admin:** should dialogs become slide-up sheets on phones, like the shop's Filter & Sort? I recommend yes.
