# Glide Select on Website Journey

**0 px of surrounding movement in 3,291 sampled frames.** [Compare the 46 Owner screenshots](index.html) or open the [1440 English filters before](before/en-1440-filters-closed.png) and [after](after/en-1440-filters-closed.png).

## Closed controls

The branch fast-forwarded to `484e9e5e` including JOURNEY-CALM. At `4e16c562`, [JourneyControls](../../../src/components/admin/overview/JourneyControls.tsx) and [ShareLink](../../../src/components/admin/overview/ShareLink.tsx) use the same 44 px Glide Select size as Products and Orders. [Journey CSS](../../../src/components/admin/overview/journey.module.css) leaves the native fields hidden and preserves label spacing and the reserved destination slot. A search of all 71 tracked CSS files found no other screen reversing the trigger and mirror.

The first navigation check caught a 939 px scroll to the top when Split by changed from Language to Device. At `31d6f2bf`, the handler requests the exact chosen query before navigating. Each delayed navigation made one request, showed `aria-busy` with 65% opacity, updated the heading and kept the viewport still.

## Screenshots

Each pair shows the closed control and its open menu. The gallery also includes all six matching English desktop views before the change.

| Owner view | Filters | Share a tracked link | Split by |
| --- | --- | --- | --- |
| English 1440 | [Closed](after/en-1440-filters-closed.png) · [Open](after/en-1440-filters-open.png) | [Closed](after/en-1440-share-closed.png) · [Open](after/en-1440-share-open.png) | [Closed](after/en-1440-split-closed.png) · [Open](after/en-1440-split-open.png) |
| Kiswahili 1440 | [Closed](after/sw-1440-filters-closed.png) · [Open](after/sw-1440-filters-open.png) | [Closed](after/sw-1440-share-closed.png) · [Open](after/sw-1440-share-open.png) | [Closed](after/sw-1440-split-closed.png) · [Open](after/sw-1440-split-open.png) |
| English 390 | [Closed](after/en-390-filters-closed.png) · [Open](after/en-390-filters-open.png) | [Closed](after/en-390-share-closed.png) · [Open](after/en-390-share-open.png) | [Closed](after/en-390-split-closed.png) · [Open](after/en-390-split-open.png) |
| Kiswahili 390 | [Closed](after/sw-390-filters-closed.png) · [Open](after/sw-390-filters-open.png) | [Closed](after/sw-390-share-closed.png) · [Open](after/sw-390-share-open.png) | [Closed](after/sw-390-split-closed.png) · [Open](after/sw-390-split-open.png) |

## Verification

- [Before](before.json) and [after](after.json) measurements matched for all 112 positions and sizes across English and Kiswahili at 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels.
- [58 sequences](frames.json) measured viewport positions and sizes every animation frame, including the filter slots, Apply, reset, Share language, link, copy button and Split by. The pressed chip can scale within its slot. The split heading can change text width. The maximum measured change was **0 px**.
- At 390 and 1440, Chromium exercised all five filters, Share posting channel, Shop → Category → Product → Shop, both optional pickers and Split by. Checks covered pointer and touch selection, keyboard focus, Escape, selected form values and generated links. The other five widths used reduced motion and keyboard selection on Source.
- On `31d6f2bf`, `npm run typecheck`, `npm run lint`, `npm run test` and `npm run build` passed. ESLint reported 11 warnings outside the changed files. All 1,679 tests passed in 153 files. Existing Vite configuration and mock-link warnings remain.

[Capture script](capture.mjs) modes were `before` on the merged base, then `after` and `motion` on the fixed build. Checks used a signed-in local Owner and the isolated Supabase instance for this worktree on 127.0.0.1. The shelf was empty, so [temporary choices](choices.mjs) supplied two local products and a zone for the interaction checks. Cleanup verified their removal. No hosted database, push or deployment was involved.
