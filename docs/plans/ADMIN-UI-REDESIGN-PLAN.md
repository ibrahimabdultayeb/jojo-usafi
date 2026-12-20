# Admin UI redesign with React Bits

20 December 2026 · Staff workspace (/admin) · free React Bits components only

## 1. Why the live site looks the same

- **Nothing has been published yet.** The live site (jojo-usafi.vercel.app) is built from the copy on GitHub. Its newest version there is "Build 12". All the work since then is saved only on this computer, 111 commits ahead of GitHub. Publishing is your decision (see section 7).
- **Even after publishing, the recent rounds would look the same when nothing is moving.** The admin animation rounds were deliberately built so every page looks identical once it settles; they only add movement. That is why every report said "0 px difference".
- **This redesign is different:** it is meant to change how the admin looks.

## 2. What is wrong today (from your screenshots)

- **Sidebar scrollbar:** the browser's own scrollbar sits right against the icons and badges, in both the expanded and the collapsed sidebar.
- **Bottom of the sidebar:**
  - The last page link is cut off.
  - In the collapsed rail, Windows' scroll arrows sit on top of the last icon.
  - Your initials and the sign-out button are squashed together.
- **Wide screens:** on your 2,560-pixel-wide screen the content is only about 1,270 px wide, so almost half the screen is empty.
- **Number cards ("At a glance"):**
  - They are tall with empty middles.
  - Only Revenue has a change badge and a line; the others don't.
  - The small grey text is hard to read.
- **Dense info line:** the line under the cards ("Orders placed (excl. cancelled) · By placement date 0 · …") crams several figures into one sentence.
- **"ROBLOX" box:** a box reading "ROBLOX" sits on the Daily trend chart. We're checking whether the site draws it or a browser extension does.
- **Every other page:** a full audit of every admin page at six screen sizes is running now (section 5). Its findings get added here.

## 3. Design rules for the redesign

- **Keep the identity:** the dark navy workspace, blue accents and Jojo logo. It's a tool staff use all day, so it stays calm and easy to read, with glow and motion used sparingly.
- **Free React Bits components only.** Each one is saved in `docs/reference/reactbits/` and credited in `THIRD_PARTY_NOTICES.md`. The licence allows using them inside our app but not reselling the components themselves; the survey is confirming this.
- **Animation must mean something:** show what changed, confirm an action, or guide the eye. No cursor effects, 3D galleries or anything that slows staff down.
- **Always accessible:**
  - Works with the keyboard and screen readers.
  - Respects "reduce motion".
  - Never waits for an animation before an action happens.
- **Speed budget:**
  - At most one moving background per screen, and it pauses when hidden.
  - Switching pages stays at the roughly 0.25–0.45 s measured in the last speed check.
- **Shared building blocks:** card, number tile, status chip, button, switch, list row, empty state and page header are each built once and used on every page. Every page then matches, and one fix improves all of them.
- **Wide screens:** content grows to about 1,600 px and stays centred, so it's never stretched edge to edge or lost in empty space.
- **Phones first:** staff use this on the go.

## 4. Which React Bits pieces go where

**Final, from the survey of all 239 free components** ([full catalogue](../design/REACTBITS-ADMIN-CATALOGUE.md)). It found 12 new pieces worth using and 9 already in the project to keep. The other 218 are flashy effects that don't suit a staff tool, or "maybe later".

| Where in the admin | React Bits piece | Status |
|---|---|---|
| Collapsed sidebar: page names on hover and keyboard focus | [Warm Tooltip](https://reactbits.dev/micro/warm-tooltip) | building (wave 1) |
| Sidebar and wide-table scroll edges, instead of a scrollbar | [Gradual Blur](https://reactbits.dev/animations/gradual-blur) | building (wave 1) |
| Number cards, one shared look | [Spotlight Card](https://reactbits.dev/components/spotlight-card) + [Counter](https://reactbits.dev/components/counter) | building (kit A) |
| Order, sync and save status | [Status Mark](https://reactbits.dev/micro/status-mark) beside the status text | building (kit A) |
| Every on/off switch, e.g. "Compare with previous period" | [Squish Switch](https://reactbits.dev/micro/squish-switch) | building (kit A) |
| Cancel order, delivery failed, discard | [Hold Button](https://reactbits.dev/micro/hold-button): hold to confirm | building (kit B) |
| Undo after resolving or removing something | [Fuse Button](https://reactbits.dev/micro/fuse-button) | building (kit B) |
| "Saved", error and undo messages | [Swipe Toast](https://reactbits.dev/micro/swipe-toast) | building (kit B) |
| Radio choices (payment method, reasons, roles) | [Jelly Radio](https://reactbits.dev/micro/jelly-radio) | kit C (next) |
| Checkboxes, filters, packing checklist | [Spring Check](https://reactbits.dev/micro/spring-check) | kit C (next) |
| Stock counts and quantities (prices stay typed) | [Scrub Field](https://reactbits.dev/micro/scrub-field) | kit C (next) |
| Sidebar page tree | [Branched Menu](https://reactbits.dev/micro/branched-menu) | keep |
| Date-range tabs and filters | [Rubber Segment](https://reactbits.dev/micro/rubber-segment) | keep |
| Dropdowns | [Glide Select](https://reactbits.dev/micro/glide-select) | keep |
| Lists | [Animated List](https://reactbits.dev/components/animated-list) | keep |
| Charts | [Activity Ribbon](https://reactbits.dev/micro/activity-ribbon), [Context Meter](https://reactbits.dev/micro/context-meter) | keep |
| Loading | [Lattice Loader](https://reactbits.dev/micro/lattice-loader) | keep |
| Sign-in background | [Pattern Waves](https://reactbits.dev/backgrounds/pattern-waves), on sign-in only | keep |

**Changed from the draft:**
- **Call Chip:** it's an AI-chat element, not a phone control, so customer phones get a plain "Call" button.
- **Chapter Rail:** dropped. Settings get a simple section list instead.
- **Border Glow:** dropped. It duplicates Spotlight Card and ignores "reduce motion".
- **Maybe later:** custom date range (Trim Range), phone swipe rows (Swipe Row) and the stock gauge (Slosh Gauge).
- **No moving backgrounds behind data.**

**Look:**
- Near-black workspace with charcoal-navy cards, thin hairline borders and 12 px corners.
- Blue is the only accent.
- Light appears only as a response (a faint edge glow under the pointer), never as decoration.
- Big numbers in even-width digits.
- Quick, calm motion, with springy feel only on things you touch.

## 5. Build order and who does what

Each worker has its own copy of the project. I check its files and merge them before the next step builds on them.

**Wave 1 - running now, in parallel**
- **Frontend: sidebar done and merged** ([report](../qa/ADMIN-UI-SHELL/REPORT.md)).
  - No visible scrollbar; soft fades show when there's more to scroll.
  - All 14 links fit at 1440×900.
  - A 72 px collapsed rail with centred icons, corner counts and name pop-ups (React Bits Warm Tooltip).
  - A 276 px open sidebar.
  - An avatar menu for your profile and sign-out.
  - Checked at 4 screen sizes, open and collapsed, English and Swahili, with reduced motion, and keyboard-only.
- **Design Critic:** surveys all 239 free React Bits components and returns the final "what goes where" list (section 4) plus a visual direction.
- **QA: audit done and merged.** It covered all 25 admin pages at six screen sizes, with the sidebar open and collapsed: 284 screenshots ([audit](../qa/ADMIN-UI-AUDIT/REPORT.md)).
  - **Top fixes:**
    - the sidebar's width and scrolling
    - a clear end to the page list
    - a roomier account area
    - page widths that suit each page on wide screens
    - one shared layout for number cards
    - a visible work queue on phones
    - honest, quiet list buttons
    - easy-to-scan orders and customers
    - one shared record layout for Products, Inventory and Media
    - one style for toolbars, fields and buttons
  - **"ROBLOX" box:** it's not in our code or in any rendered page. It's almost certainly a browser extension or overlay on your computer.
- **Swahili coverage (Content & Localisation): done and merged** ([report](../qa/ADMIN-I18N/REPORT.md)).
  - Every admin page, message and error now follows the chosen language, and the admin remembers it.
  - Translation labels went from 915 to 1,622, with English and Swahili in sync.
  - I combined its change to the "Saved" messages with Kit B's new look by hand.
- **Sidebar in Swahili (Frontend): done and merged** ([report](../qa/ADMIN-I18N-SHELL/REPORT.md)).
  - What changed: the sidebar, name pop-ups, profile menu, breadcrumb and phone menu.
  - Fit: nothing is cut off at any size.
- **Everything the page redesigns need is in place.** They start as soon as you approve the mockups (section 7).

**Wave 2 - shared building blocks (started early, in separate files from the sidebar)**
- **Survey: done and merged.**
- **Kit A (Design Critic): done and merged** ([report](../qa/ADMIN-UI-KIT-A/REPORT.md)).
  - Style tokens.
  - Rolling numbers.
  - Number cards with one fixed layout, so there are no empty middles and long Swahili labels wrap.
  - Status icons and chips.
  - Springy switches.
  - A hidden `/admin/kit` page that shows them all.
- **Mockups for your approval (Design Critic), running:** Overview, Orders, an order, Products and Store Settings, drawn with the kit at desktop, wide-screen and phone sizes. You approve the look before workers build the real pages.
- **Kit B (Accessibility & Performance): done and merged** ([report](../qa/ADMIN-UI-KIT-B/REPORT.md)).
  - A hold-to-confirm button: press and hold, or hold Space, to cancel an order. It can't fire twice.
  - An undo button with a shrinking fuse that pauses while you hover.
  - Swipe-away "Saved"/error messages: the same message system as before, with a new look.
  - Shown on `/admin/kit`. Tested with a real local save, restored afterwards.
- **Kit A review (Accessibility & Performance): done and merged** ([report](../qa/ADMIN-UI-REVIEW-A/REPORT.md)). It fixed 8 problems before any page uses the kit:
  - **Speed:** spinning status icons made the browser re-measure the page on every frame. On a slowed-down phone, a number update now takes 7.8 ms instead of 17.8 ms, with 1 layout pass instead of 43.
  - **Switches:**
    - dragging one saved before you let go
    - Escape didn't undo the drag
    - a held key could save twice
    - switches vanished in Windows high-contrast mode
  - **Screen readers:** the reading order of the number cards was fixed, the info buttons are now large enough to tap, and there are no double announcements.
  - Still to do by hand: a real phone and a real screen reader.
- **Kit C (Frontend): done and merged** ([report](../qa/ADMIN-UI-KIT-C/REPORT.md)).
  - Radio choices as big chips.
  - Checkboxes, including a "some selected" state.
  - A stock-count field you can type in, step with +/− or drag with a mouse; it never hijacks phone scrolling.
  - One shared page header.
  - Page widths: Overview and lists now use up to 1,600 px, centred, with 880 px (forms) and 720 px (reading) available for the page pass.
- **All three kit batches are on `/admin/kit`.** 1,086 tests pass.
- **No collisions:** each kit worker stays in its own files, and I add the licence credits centrally.

**Wave 3 - pages, in parallel (who does which may shift with availability)**
- Overview, Website Journey and Reports
- Orders, Order Issues and order details
- Products, Inventory, Media Library and Customers
- Settings: Delivery Zones, Catalogue Sync, Team & Permissions, Store Settings, Website and Activity Log
- Sign-in screens, including the greyed-out form while "Checking your link…" loads

**Wave 4 - final check, then your decision**
- QA and Accessibility & Performance review every page together.
- You look at it on this computer, then decide whether to publish.

## 6. How each step is checked

- Before every merge, all 5 project checks pass: type check, code lint, English/Swahili text check, 1,043+ tests, and a production build.
- **Screenshots:** before and after at phone, tablet, laptop and wide-screen sizes, sidebar open and closed, in English and Swahili.
- **Keyboard and motion:** keyboard-only and reduced-motion runs. Animation is checked over time, not from a single still image.
- **Speed:** page-switch speed is re-measured with the same method as the last speed check.
- **Test data only:** a local test database. No real orders, emails or customer data are touched.
- **My review:** I check each worker's files before merging and report what was actually done.

## 7. Decisions for you

**Layout approved (20 Dec):** "yes it's perfect", along with the five recommendations below. Two changes were requested:
- **Theme:** too dark; make it lighter and brighter. Three options are being drawn on the approved Overview: Daylight (light), Navy rail (light with a navy sidebar) and Slate (a lighter dark). You'll pick one.
- **Charts:** they must look intentional and work. Frontend is building a clickable prototype.

**Building now, in parallel, using colour tokens only so the chosen theme applies everywhere at once:**
- Orders list (Backend)
- Products list (SEO Researcher)
- Store Settings (Content & Localisation)

Overview waits for the chart prototype and your theme choice.

**The mockups you approved** ([open them](../design/admin-mockups/index.html), [notes](../design/admin-mockups/README.md)). They cover Overview, Orders, one order, Products and Store Settings at desktop, wide-screen and phone sizes. Five questions, each with the designer's recommendation:
1. **Hover glow:** keep it as a faint edge light on Overview cards only, never on list rows? *Recommended: yes.*
2. **Wide pages:** stop at about 1,600 px on your 2,560 screen, using the extra room for more columns rather than stretching? *Recommended: yes.*
3. **Orders list:** let "Start preparing" and "Send out for delivery" work straight from the list, with 5 seconds to undo? Anything involving money, calls or cancelling still opens the order. *Recommended: yes, for those two only.*
4. **Store Settings:** one Save bar that warns you if you leave with unsaved changes, instead of saving each field as you leave it? *Recommended: Save bar.*
5. **New settings sections** (Alerts, and Language & prices): add them later, once WhatsApp sending works? *Recommended: later.*

Rule for builders: show only figures the app really has. Anything the mockups imply that needs new data (for example "about 1 day of stock left") is built only if the data exists, or left out.

**Earlier decisions:**

1. **Publishing.** Nothing goes live until you say so. I can show each wave on this computer as it lands, or publish a private preview link first; that needs pushing to GitHub, with your OK.
2. **How bold.** I recommend a calm look with glow only on key numbers and main buttons. Say if you'd like more energy.
3. **Your GitHub copy is public.** Anyone can see github.com/ibrahimabdultayeb/jojo-usafi.
   - The React Bits licence allows using its components inside your app, but not redistributing the components themselves. Ten raw React Bits source files are already on a public branch there.
   - **Simplest fix:** make the GitHub copy private: GitHub → the repository → Settings → General → Danger Zone → Change visibility. The live site on Vercel keeps working.
   - Private is also safer for a business app in general. Nothing more gets pushed until you decide.
4. **Storefront Round 5 is paused** while the admin redesign runs, as you asked. The Contact page still needs your WhatsApp and phone numbers whenever you have them.
