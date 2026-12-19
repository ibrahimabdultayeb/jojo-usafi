# Jojo Usafi · Mobile navigation · Round 1

[Compare English and Kiswahili screens](gallery.html) · [Before](before/) · [After](after/) · [Touch results](touch.txt) · [Pixel counts](desktop.txt)

## Scores

These are implementation self-ratings using the [review rubric](../MOB-UX-R1-REVIEW/REPORT.md). The ten columns cover first impression, hierarchy, navigation, thumb reach, readability, products, purchase path, feedback, polish and perceived speed. The after score is their mean.

| Area | Before | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | After |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Menu + language | 7.4 | 9 | 9 | 10 | 9 | 9 | 8 | 9 | 9 | 9 | 9 | **9.0** |
| Search | 6.8 | 9 | 9 | 10 | 9 | 9 | 9 | 10 | 9 | 9 | 9 | **9.2** |
| Cart drawer | 8.1 | 9 | 9 | 9 | 9 | 9 | 9 | 10 | 9 | 9 | 9 | **9.1** |

- **Menu** moves frequent tasks into four tiles and pins the language switch below the scrollable categories. Contact fills the chat position when WhatsApp is unavailable. Categories remain text links with ArrowSwap. [Before](before/390-sw-menu.png) · [After](after/390-sw-menu.png)
- **Search** now shows a range of best-selling product families, categories and up to five local searches. The first pass showed three similar scents, so the final selection prioritises different categories. Typing "det" produced six 64 px rows and a link to all 14 results. Longer names have two lines and limited space beside the photo. [Before](before/390-en-search.png) · [Discovery](after/390x844-discover.jpg) · [After](after/390-en-search.png)
- **Cart** adds up to two in-stock best sellers from the basket's categories for one or two lines. The drawer keeps Checkout reachable, though related products can require scrolling on small screens. [Before](before/390-en-cart.png) · [After](after/390-en-cart.png) · [Landscape](after/844x390-cart.jpg)
- **Dock** replaces the cart pill and phone support circle. It yields to the shared page bar and uses the existing verified WhatsApp helper. [Before](before/390-en-header.png) · [After](after/390-en-header.png)

## Phone and tablet checks

All 24 Chromium touch runs passed on the final production build. Width and height were 360×640, 390×844, 390×734, 412×915, 844×390 and 768×1024 CSS pixels. Each ran in EN and SW, with normal and reduced motion. In touch.txt the last boolean means reduced motion.

Browser assertions covered dock height and scroll direction, page-bar takeover, Contact fallback, category and best-seller suggestions, empty results, loaded visible photos, direct add, history clearing, swipe dismissal, the menu shortcuts, checkout hit testing, announcement dismissal across language navigation, and restoring the open menu. A 65 px search drag stayed open and a 95 px drag closed it. The initial synthetic swipe sent movement in a burst and swallowed the next tap. The repeat spaced movement events by 60 ms.

Separate checks covered header search, one-letter input, arrow keys, Escape and restored focus, six searches retaining the last five, a simulated 370 px visual viewport, See All navigation and dock eligibility on Cart, Checkout, Track, Shop and Contact. The local configuration exercised the Contact fallback. No physical phone keyboard, live WhatsApp conversation, authenticated flow or order submission was tested.

## Desktop comparison

Chromium, English, 900 px high, reduced motion, hidden caret, paused video, the same browser-only cart and local product photos. Counts are unequal RGB pixels across full screenshots, with no mask or tolerance.

| Width | Header | Menu | Search | Drawer | Home bottom |
|---|---:|---:|---:|---:|---:|
| 1280 | 0 | 0 | 0 | 0 | 0 |
| 1440 | 0 | 0 | 0 | 0 | 0 |
| 1920 | 0 | 0 | 0 | 0 | 0 |

The first run exposed a 409-pixel cart divider change from a hidden list item. The final implementation omits the recommendation markup on desktop. Early browser routing also blocked local product storage. Both builds were recaptured with those public image GETs allowed. Sequential overlay captures varied by up to 38 pixels around underlying page edges. The final cart and search pairs each open directly on a fresh home page on both builds. All 15 pairs in the two folders match.

## Verification and handoff

Baseline `839e3a1f` and final application `070411b2` were built against local Docker. All checks passed on the final source. TypeScript was rerun after Next regenerated its types.

- `npx tsc --noEmit` and `npx eslint src --quiet`
- `npm run i18n:check` across 866 keys
- `npm test --silent` with 1,029 tests across 103 files
- `npm run build` with 224 static pages

Changes cover StorefrontLayout, Header, MobileDock, MobileSearch, QuickProduct, StaggeredMenu, SlideOver, CartDrawer, AnnouncementBar, mobile navigation styles and hooks, and both dictionaries. The shared bottom-bar contract is unchanged.

Browser requests were limited to local reads. Port 3001 was stopped by the launched server PID. No hosted database, reset, push or deployment. The independent rating and physical phone check with the integrated product and checkout bars remain for the next review.
