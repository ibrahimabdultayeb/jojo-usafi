# G1 · Product forms

20 December 2026 · Local staff admin · [Motion plan](../../plans/ADMIN-MOTION-PLAN.md) · [Baseline audit](../ADM-MOTION-R0/REPORT.md)

## Product editor and photo feedback

The price fields still save on blur. Typing a change fades in Unsaved or Haijahifadhiwa. The existing SaveState slot shows the request outcome, and a confirmed save triggers a toast. A rejected product edit keeps the draft. Try Again reads the latest fields, reuses the existing version check and restores focus to the action. Stock receipts remain explicit ledger operations and are never replayed automatically.

Receive, Count, the reason selector and the More details sections use Collapse. Validation uses the existing hint space and Appear. Switches keep their track and glide while the request is pending, then return to the confirmed state on failure. The editor uses the shared Button states for stock and lifecycle actions.

The photo preview uses a temporary browser URL and the existing image frame. An indeterminate progress bar runs during upload because the server action does not expose transferred bytes. The preview stays over the saved image until it loads. Removal fades back to the placeholder. The caption and remove control fold into place. The card grid compensates for the missing-photo chip wrapping on a phone. Reduced motion suppresses travel and leaves state cues visible.

## Cost Prices

The CSV preview opens with Collapse. AnimatedList keeps the table structure and caps the entry stagger. CountTo shows ready, skipped, review and saved totals. Apply reports the actual server outcomes. The inline editor keeps its form and uses the same button feedback and notifications. The cost history uses keyed list entries. Existing validation, permissions, server actions, monetary calculations and database rules are unchanged.

The changes are limited to ProductEditor, EditorParts, ProductPhoto, CostUpload, CostEditor and productEditor.module.css in `src/components/admin/products/`. The two route pages already passed the required data. No storefront or shared motion files changed.

## Timed captures and local restoration

The [R0 strip recorder](../ADM-MOTION-R0/strip.mjs) sampled 0, 60, 120, 200 and 400 ms plus a settled frame. All 32 JPEGs are below 150 KB. The editor captures use the 0.25× animation clock. Cost captures use the normal clock so the requestAnimationFrame counters and server responses stay in sync. The labels show measured times, which can run past the target when a screenshot takes longer. A crop shows the changing control or notification.

| Interaction | 1440 × 900 | Reduced | 390 × 844 | Reduced |
| --- | --- | --- | --- | --- |
| Featured save | [View](1440-full-save.jpg) | [View](1440-reduced-save.jpg) | [View](390-full-save.jpg) | [View](390-reduced-save.jpg) |
| Failed save | [View](1440-full-failed.jpg) | [View](1440-reduced-failed.jpg) | [View](390-full-failed.jpg) | [View](390-reduced-failed.jpg) |
| Receive stock | [View](1440-full-expand.jpg) | [View](1440-reduced-expand.jpg) | [View](390-full-expand.jpg) | [View](390-reduced-expand.jpg) |
| Photo upload | [View](1440-full-upload.jpg) | [View](1440-reduced-upload.jpg) | [View](390-full-upload.jpg) | [View](390-reduced-upload.jpg) |
| Photo removal | [View](1440-full-remove.jpg) | [View](1440-reduced-remove.jpg) | [View](390-full-remove.jpg) | [View](390-reduced-remove.jpg) |
| CSV preview | [View](1440-full-preview.jpg) | [View](1440-reduced-preview.jpg) | [View](390-full-preview.jpg) | [View](390-reduced-preview.jpg) |
| Apply costs | [View](1440-full-apply.jpg) | [View](1440-reduced-apply.jpg) | [View](390-full-apply.jpg) | [View](390-reduced-apply.jpg) |
| Inline save | [View](1440-full-inline.jpg) | [View](1440-reduced-inline.jpg) | [View](390-full-inline.jpg) | [View](390-reduced-inline.jpg) |

The session script confirmed `http://127.0.0.1:54321`. The local staff seed found existing disposable accounts and skipped creation. Chromium signed in as the disposable owner. Production builds ran one at a time with `npx next start -p 3001`.

- On EP05-A02 the browser interrupted one Featured request before delivery. The switch rolled back, kept focus and offered Try Again. Retry saved successfully and the next save restored Featured to off. The controls and their final values were checked again after navigation.
- On EP01-B06 a blocked price submission preserved the edited string and focus in English and Kiswahili. The invalid offer message moved the next form by 0 CSS px in both languages. Invalid counts and malformed CSV headers displayed errors. The keyboard opened a details fold. No stock change was submitted.
- On EP14-A01 the existing EP14-A02 image served as a temporary local test file. The editor was checked for a loaded image and restored to Add a photo. The media action intentionally retains detached files and audit history.
- On EP01-A06 the CSV contained one ready row, one malformed amount and one unchanged row. The application saved one change, skipped two and flagged one for review in all four runs. The inline form restored the original TSh 6,840 from TSh 6,841. Database reads confirmed restoration. The append-only cost history retains the test and restoration entries.

## Settled comparisons and scores

The reference is the unmodified local merge `8bf11fef`, including setup `08e9fb79`. Each screen was loaded twice per build after local owner sign-in, with reduced motion, network idle, fonts ready, visible images decoded and 1.4 seconds to settle. Chromium used software rendering, full rasterisation and one raster thread. Every RGB pixel was compared without masking or tolerance.

| Screen | Viewport | First pair | Second pair | Within each build |
| --- | --- | ---: | ---: | ---: |
| EP05-A02 | 1440 × 900 | 0 | 0 | 0 |
| EP05-A02 | 390 × 844 | 0 | 0 | 0 |
| Cost Prices | 1440 × 900 | 0 | 0 | 0 |
| Cost Prices | 390 × 844 | 0 | 0 | 0 |

The first comparison exposed a missing 30 px SaveState slot on phones. Restoring the original markup fixed the offset. The caption needed a small clip margin to preserve a glyph edge. A later 53-pixel desktop difference was entirely in the live Order Issues badge. Rebuilding the original merge reproduced the same change against its earlier capture. The table uses the recaptured reference with matching data.

### R0 self-assessment

The mean uses applicable criteria only. These are implementation review scores. Independent review remains with the lead.

| Screen | Continuity | Feedback | Loading | Lists | Overlays | Navigation | Timing | Stability | Access | Polish | Mean | R0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Product editor | 9 | 10 | 8 | — | 9 | 8 | 9 | 9 | 10 | 9 | **9.0** | 4.9 |
| Cost Prices | 9 | 10 | 8 | 10 | — | 8 | 9 | 9 | 9 | 9 | **9.0** | 4.2 |

Both flows now acknowledge pending operations and confirmed outcomes. Keyboard focus, retained input, linked preview results and reduced-motion cues account for most of the improvement. Shared route loading and navigation remain outside G1. The recorder still measures reflow during collapses and when reduced motion skips expansion. On the 390 px reduced-motion upload, the header lost its missing-photo chip and controls reflowed immediately. The recorder measured 0.0663 layout shift excluding recent input. The image frame retained its size. In standard motion the card position glided and the same measurement was 0.0014. Removal returned focus to Add a photo in all four runs.

## Checks and limits

- Passed `npx tsc --noEmit`, `npx eslint src --quiet` and `npm run i18n:check` with 899 keys.
- Passed `npm test --silent` with 1,043 tests across 106 files. `npm run build` passed with the existing PdpAddBar and PhotoZoom warnings.
- Checks used the local stack only. One early inline assertion ran before the save completed. The recovery check confirmed the original value. The revised test waits for completion and checks the stored value. A slowed-clock counter capture was repeated at normal speed with visible count assertions.
- These are Chromium checks with an owner account. No production data, account reset, push or deployment was involved. Other roles, physical devices and other browser engines were not tested.
