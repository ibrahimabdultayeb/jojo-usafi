# UI-13 design review: need-tile spacing fix

Reviewer: Jojo, Design Critic. Reviewed main at `a3bdc66` (contains UI-13 fixes `0e9c105`, `45d63a6`). Review only; I measured nothing, as agreed.

## Verdict: APPROVED WITH NITS

The overlap problem I raised in UX-03 is fixed, and it was fixed once in the shared grid rather than per language. The desktop look is unchanged. One gap: the phone screenshot is missing (see below).

## One line per screenshot

- **sw-390-needs.jpg: NOT REVIEWED.** The file is not in `docs/qa/UI-13/img/`; only three of the four reported images exist. Frontend's numbers say the arrow sits on the last line at 390/430 (20/20), but I haven't seen it. Please commit the image.
- **sw-1024-needs.jpg: good.** Headings stay on 2 lines (Personal care was 4). The brand line and the product sit in separate columns with clear space between them. Paired tiles line up, and each button now ends with the arrow beside its last word ("Nunua za usafi wa nyumba →").
- **en-1024-needs.jpg: good.** Same grid, headings and buttons read cleanly. "Shop housekeeping →" no longer touches the Multix can.
- **sw-1440-needs.jpg: good.** Large cut-outs, the original composition and the dark navy/green tiles are all intact. Personal care takes 3 lines but stays clear of the bottle, and paired tiles stay equal height.

## Nits (none blocks approval)

1. At 1024 the product images are small (110 px), so there is an empty band between the brand line and the button. It is tidy, not wrong.
2. At 1024 the brand line wraps to two lines ("Chap Chap · / Multix", "Quack · Zero / Stain"). A little awkward; keeping each brand name together would read better.
3. At 1440 the Housekeeping tile's text sits closer to the Multix can than the other tiles do. It is clear of it, but the tightest spot.

## Fixes needed

None. If wanted, nit 2 can be handled in `src/views/showroom.css` by stopping the brand line `.showroom-tile-copy p` from breaking inside a brand name (for example, a non-breaking space inside each name in `Showroom.tsx`).
