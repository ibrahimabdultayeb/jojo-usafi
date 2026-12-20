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

**Draft.** A worker is checking every free component now, and its final list will replace this table. "Keep" means the project already uses it.

| Where in the admin | React Bits piece | Status |
|---|---|---|
| Collapsed sidebar: page names on hover/focus | [Warm Tooltip](https://reactbits.dev/micro/warm-tooltip) | building now |
| Sidebar top/bottom edges instead of a scrollbar | [Gradual Blur](https://reactbits.dev/animations/gradual-blur) (or a plain fade) | building now |
| Sidebar page tree | [Branched Menu](https://reactbits.dev/micro/branched-menu) | keep |
| Number cards (Overview, Reports) | [Spotlight Card](https://reactbits.dev/components/spotlight-card) or [Border Glow](https://reactbits.dev/components/border-glow), with [Count Up](https://reactbits.dev/text-animations/count-up) | draft |
| Order status chips and the "Right now" row | [Status Mark](https://reactbits.dev/micro/status-mark) | draft |
| "Compare with previous period" and settings switches | [Squish Switch](https://reactbits.dev/micro/squish-switch) | draft |
| Custom date range | [Trim Range](https://reactbits.dev/micro/trim-range) | draft |
| Date-range tabs and filters | [Rubber Segment](https://reactbits.dev/micro/rubber-segment) | keep |
| Dropdowns | [Glide Select](https://reactbits.dev/micro/glide-select) | keep |
| Orders, products and customers lists | [Animated List](https://reactbits.dev/components/animated-list), plus [Swipe Row](https://reactbits.dev/micro/swipe-row) on phones | draft |
| Cancel order, mark as paid, delete | [Hold Button](https://reactbits.dev/micro/hold-button) or [Slide Commit](https://reactbits.dev/micro/slide-commit) | draft |
| "Saved" and error messages | [Swipe Toast](https://reactbits.dev/micro/swipe-toast) | draft |
| Customer phone numbers | [Call Chip](https://reactbits.dev/micro/call-chip) | draft |
| Checkboxes and radio choices | [Spring Check](https://reactbits.dev/micro/spring-check), [Jelly Radio](https://reactbits.dev/micro/jelly-radio) | draft |
| Price and stock numbers | [Scrub Field](https://reactbits.dev/micro/scrub-field) | maybe |
| Stock level at a glance | [Slosh Gauge](https://reactbits.dev/micro/slosh-gauge) | maybe |
| Settings page sections | [Chapter Rail](https://reactbits.dev/micro/chapter-rail) | draft |
| Charts | [Activity Ribbon](https://reactbits.dev/micro/activity-ribbon), [Context Meter](https://reactbits.dev/micro/context-meter) | keep |
| Content appearing as a page opens | [Animated Content](https://reactbits.dev/animations/animated-content) / [Fade Content](https://reactbits.dev/animations/fade-content) | draft |
| Loading | [Lattice Loader](https://reactbits.dev/micro/lattice-loader) | keep |
| Backgrounds | [Pattern Waves](https://reactbits.dev/backgrounds/pattern-waves) (workspace); [Soft Aurora](https://reactbits.dev/backgrounds/soft-aurora) or [Dark Veil](https://reactbits.dev/backgrounds/dark-veil) for sign-in | review |

## 5. Build order and who does what

Each worker has its own copy of the project. I check its files and merge them before the next step builds on them.

**Wave 1 - running now, in parallel**
- **Frontend:** rebuilds the sidebar. No visible scrollbar (soft fades instead), everything fits at 1440×900, tidy collapsed icons with name pop-ups, a clean user/sign-out area and a smooth collapse.
- **Design Critic:** surveys all 239 free React Bits components and returns the final "what goes where" list (section 4) plus a visual direction.
- **QA:** audits every admin page at 390, 768, 1366, 1440, 1920 and 2560 px wide, expanded and collapsed, in English and Swahili, and ranks every defect by impact. It also traces the "ROBLOX" box.

**Wave 2 - shared building blocks (after wave 1 is merged)**
- One worker adds the chosen React Bits pieces once, in Jojo colours, as the shared kit: page header, number tile, card, status chip, switch, toast, hold-to-confirm button, list row, empty state, and wider page widths.
- Accessibility & Performance reviews the kit for keyboard use, screen readers, reduced motion and speed before any page uses it.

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

1. **Publishing.** Nothing goes live until you say so. I can show each wave on this computer as it lands, or publish a private preview link first; that needs pushing to GitHub, with your OK.
2. **How bold.** I recommend a calm look with glow only on key numbers and main buttons. Say if you'd like more energy.
3. **Storefront Round 5 is paused** while the admin redesign runs, as you asked. The Contact page still needs your WhatsApp and phone numbers whenever you have them.
