# Admin motion A1

The branch started from the lead’s contract at `08482ec6`. The first implementation checkpoint is `0ef00417`. No push, deployment, database reset or storefront edits.

## Components and examples

Import each named export from its own file in `@/components/admin/motion`. Each imports `layout-motion.css`. All four accept an optional `className`. Use them inside `.admin-root`.

### Collapse

```tsx
<Collapse open={expanded}>
  <div className="admin-card">{details}</div>
</Collapse>
```

The content stays mounted, preserving form state. The outer grid transitions between zero and one fraction of its natural content height. A closed panel becomes inert immediately. Put padding inside. Keep the trigger outside and link it with aria-expanded and aria-controls.

### Reveal

```tsx
<Reveal ready={orders !== undefined} skeleton={<OrderRowsSkeleton />}>
  {orders && <OrderRows orders={orders} />}
</Reveal>
```

Use a shape that matches the expected result. Both layers share one grid cell during the swap, so the taller layer sets the minimum space. A ready first render skips the skeleton. Handle failed requests separately and treat a successful empty array as ready.

Next replaces the entire loading boundary on navigation. In `admin/loading.tsx` the Orders fallback renders the pending side of Reveal. RouteFallback preserves an inert, fixed-size visual copy through the exit while the real server page enters. The existing slow-request recovery action remains available during loading. Inventory and Media also use RouteFallback. Keep it around loading UI only.

### Appear

```tsx
<Appear show={open} from="top">
  <div role="status">{message}</div>
</Appear>
```

Keep Appear mounted and toggle `show`. The default `bottom` rises, `top` opens from above and `none` fades. Preserve the child until exit finishes. Inert starts on close and reopening cancels removal. The caller owns Escape and focus return. This component never captures focus.

### GlideIndicator

```tsx
<div className="relative">
  <GlideIndicator active={selected} />
  {options.map(option => (
    <button key={option} role="tab" aria-selected={option === selected}
      className="relative" onClick={() => setSelected(option)}>
      {option}
    </button>
  ))}
</div>
```

Add the indicator to an existing positioned group and retain its keyboard logic. `active` is a string or number. The default selector is `[aria-selected="true"]`. For radio groups pass `selector="label:has(:checked)"`. The group should be the items’ offset parent. The indicator uses translate and horizontal scale for width, observes size and text changes, and ignores pointer input.

Orders has multi-select filters and one exclusive sort group. Only the existing sort selection in AdminToolbar gets the glide. RubberSegment has its own size, drag, squash and spring behavior, which would change the native control.

## Reduced motion and navigation

Use the shared CSS contract. Reduced motion removes travel and scale, switches the selection directly, and makes collapse and presence changes effectively immediate. Color, background, border, opacity and focus indicators remain. Quick color changes use the 120 ms token. No token additions were needed.

Sidebar layout commits immediately. The temporary surface uses transform while the new navigation appears. Branches use grid, opacity and icon rotation. The active connecting line fades in. Dialog, notice and page movement use the shared timing and distance. The sidebar stays mounted during page changes.

## Frame strips

Each JPEG contains five cropped Chromium screenshots from left to right at 0, 60, 120, 200 and 400 ms. The browser’s animation clock was paused and sampled at those offsets for repeatability. These demonstrate interpolation, not frame rate. Each image is below 150 KB.

| Capture | 1440 × 900 | Reduced | 390 × 844 | Reduced |
|---|---|---|---|---|
| Products to Orders | [Strip](orders-1440-full.jpg) | [Strip](orders-1440-reduced.jpg) | [Strip](orders-390-full.jpg) | [Strip](orders-390-reduced.jpg) |
| Orders sort | [Strip](glide-1440-full.jpg) | [Strip](glide-1440-reduced.jpg) | [Strip](glide-390-full.jpg) | [Strip](glide-390-reduced.jpg) |
| Collapse fixture | [Strip](collapse-1440-full.jpg) | [Strip](collapse-1440-reduced.jpg) | [Strip](collapse-390-full.jpg) | [Strip](collapse-390-reduced.jpg) |
| Appear fixture | [Strip](appear-1440-full.jpg) | [Strip](appear-1440-reduced.jpg) | [Strip](appear-390-full.jpg) | [Strip](appear-390-reduced.jpg) |
| Reveal fixture | [Strip](reveal-1440-full.jpg) | [Strip](reveal-1440-reduced.jpg) | [Strip](reveal-390-full.jpg) | [Strip](reveal-390-reduced.jpg) |

Orders navigation and sort used authenticated local screens. The other strips used isolated React instances in a browser fixture. No fixture UI ships in the app. The route capture checks the skeleton and sidebar identity separately from the still images.

## Settled pixels and checks

Production builds were served by Next on port 3004. Another process owned 127.0.0.1 on that port, so the comparisons used 127.0.0.2 through 127.0.0.4. Only the local Supabase at 127.0.0.1:54321 was used. The approved staff script found the disposable users already present.

Screenshots used authenticated Chromium at device scale 1, with fonts loaded and finite animations finished. The existing saved motion preference held the continuously animated WebGL background still. Browser motion preference remained normal for parity. Comparisons count every changed RGB pixel, without masking or tolerance. The lead baseline and candidate were captured together because the session total changed during sequential runs.

The only available main reference was `origin/main` at `e575e1c9`. Its admin predates the approved stylesheet. Overview, Orders and order detail returned HTTP 500 because that build queried `orders.staff_note`, which the local schema lacks. Error screens are excluded. Restoring main’s older layouts would change the approved design.

| Screen | 08482ec6 desktop | 08482ec6 phone | Main desktop | Main phone |
|---|---:|---:|---:|---:|
| Overview | 0 | 0 | HTTP 500 | HTTP 500 |
| Orders | 0 | 0 | HTTP 500 | HTTP 500 |
| Order detail | 0 | 0 | HTTP 500 | HTTP 500 |
| Products | 0 | 0 | 1,291,801 | 327,627 |
| Settings | 0 | 0 | 1,295,944 | 329,160 |

All ten comparisons against the merged starting point are exact. Main parity is unmet.

- Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (899 keys), `npm test --silent` (1,037 tests in 105 files) and `npm run build`. The build retained existing warnings.
- No new pure functions. Direct browser checks covered inert collapse, rapid reopening, ready-first Reveal, sidebar toggling, arrow-key selection and Escape focus return.
- English and Kiswahili controls were exercised. After resizing to 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels, the Kiswahili indicator matched its selected label within 0.5 CSS pixels.
- For handoff, keep the existing sort radio semantics and use the shared primitives for additional screens. A main comparison of all five successful screens requires a compatible main revision and schema.
