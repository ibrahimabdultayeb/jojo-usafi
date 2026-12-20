# Admin feedback and confirmation kit

**All five checks passed.** A signed-in save on the local production build showed the updated toast. A second save restored the original value. I verified all three social links after reloading. No password change was needed.

20 December 2026 · ADMIN-UI W2-KIT-B · Setup merged cleanly at `029ef762` · Application checks at `3e6b66c4`

## What changed

No page or route changed. The existing admin toast provider now renders the new toast for current callers. The two new buttons are available for later adoption. There are no new dependencies.

| Piece | Integration |
| --- | --- |
| HoldButton · `455ae36f` | Pass `hint`, `instruction`, `confirmed`, `failed` and `onConfirm`. The confirmed text acknowledges the hold. Return a promise for pending work and reject it on failure, including when a server action returns an unsuccessful result. A retry requires a fresh hold. A successful control stays locked until remounted. |
| FuseButton · `25e21b78` | Mount with a unique key per reversible action. Supply `label`, `timeLeft(seconds)`, `undone`, `expired`, `onUndo` and `onExpire`. The default is 5,000 ms. Keep it mounted until resolution. Unmount cancels the timer without committing the action. |
| SwipeToast · `dcf70770` | Continue using `useAdminToast()`. The returned dismiss function, `error`, `undo`, `retry`, locale and four-second lifetime still work. Optional `tone` accepts success, info or error. Optional `action` takes `{ label, onClick }`. Errors persist. Three messages fit in the stack. Further errors queue when all slots contain errors. |
| FeedbackShowcase · `043e697a` | Import the named export from `@/components/admin/kit/showcase/FeedbackShowcase` and render `<FeedbackShowcase />` under the existing admin provider. It follows the provider language. The examples simulate pending, failure, retry and Undo without saving data. |

All new components, styles, timing and gesture helpers, and three test files live under `src/components/admin/kit/`. The only existing source files edited were `src/components/admin/motion/Toast.tsx` and `src/components/admin/motion/feedback.ts`. The sidebar, shared kit stylesheet, dictionaries, notices and showcase page are untouched.

## Browser evidence

### Signed-in local save

Chromium used the disposable local owner through the normal sign-in form at `http://127.0.0.1:3014`. In Store Settings I temporarily changed the Instagram link and selected **Save social links**. Both the test save and restoration returned successful responses and displayed **Settings Saved**. I closed each message with X. Fresh reads checked the temporary value and then the original Instagram, Facebook and TikTok values. The two local saves retain normal audit history. No orders or emails were involved.

![Settings Saved on the actual local save](real-save-3014.jpg)

### Isolated component checks

The remaining pictures and assertions came from a temporary Chromium fixture using the actual components, provider, admin styles and local font. The fixture did not require a staff session. It did not add an app route.

**Hold** · Keyboard focus, partial fill, pending, confirmation and the separate failure example.

![Hold button states](hold-states.jpg)

**Undo** · Countdown, pause, resumed countdown, restored photo and a separate expiry.

![Undo states](undo-states.jpg)

**Toast stack** · English at 1440 px with motion and Kiswahili at 390 px with reduced motion.

![English success, info and error toasts](toasts-en-1440.jpg)
![Kiswahili reduced-motion toast stack](toasts-sw-390.jpg)

## Accessibility and performance

- **28 layout checks passed.** Chromium measured 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels in EN and SW, each with normal and reduced motion. Buttons measured at least 48 px on phones and 44 px elsewhere. No horizontal overflow or misaligned close controls. Measurements waited two paint frames after each resize.
- **Hold.** Space and Enter work. Early release, moving out, Escape, losing focus and touch cancellation clear the hold. A single gesture owns the 1,200 ms deadline. The pending spinner retained the measured 196.8 × 44 px footprint. The button has a visible label, keyboard focus outline and described instruction. A separate polite status reports confirmation or failure.
- **Undo and toast.** Browser checks covered hover, overlapping focus, focus moving between toast controls, resume, expiry, persistent errors, Undo and Retry. A focused Undo accepts Escape. Escape on a toast dismisses it. Touch emulation checked short drags, cancelled gestures, swiping and X. Countdown text updates by whole second in a polite status. The toast stack announces additions without reading the entire stack again.
- **Reduced motion.** The first run exposed an empty fuse moving X away from the right edge. Commit `f8316222` hides the fuse completely. A touch check also caught the global motion rule shortening the functional hold bar. Commit `3e6b66c4` preserves its duration. At 440 ms the 3 px bar measured about 36% full. A reduced-motion toast entered with changing opacity and zero vertical shift.
- **Rendering and cleanup.** Fill and fuse use scale transforms. Swipe movement uses motion values. Geometry is read once at the start of a hold. Chromium recorded zero additional layouts during a 620 ms steady hold sample. Unmount probes found no remaining timeouts above 100 ms after an active hold, a running Undo with two transient toasts, or a pending demo.
- **Coverage limits.** Keyboard checks, browser accessibility information, status text and motion samples were inspected. No human screen-reader listening session or physical phone test ran. The integrated kit page and its sidebar variants remain for the lead after wiring.

## Project checks and handoff

I ran `. ./scripts/dev/Use-LocalSupabase.ps1` and required `http://127.0.0.1:54321` before tests, build and startup.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | Passed, 915 keys |
| `npm test` | Passed, 1,059 tests in 109 files, including 16 new interaction-logic tests |
| `npm run build` | Passed, 224 static pages generated |

The build also reported existing warnings in `PdpAddBar.tsx:24` (unused quantity) and `PhotoZoom.tsx:51` (ref used during cleanup). Neither file changed. The local server was stopped by its recorded PID 46864 and port 3014 was clear. The temporary fixture, scripts and logs were removed. No push or deployment.

**Next step for the lead** — wire the section into the kit page and add the notice lines below before integration.

## Exact notice additions

In `THIRD_PARTY_NOTICES.md`, replace the end of the React Bits heading starting at `Context Meter` with this text.

```text
Context Meter, Pattern Waves, Hold Button, Fuse Button and Swipe Toast
```

Add these three lines under the same Sources heading.

```text
- https://reactbits.dev/micro/hold-button
- https://reactbits.dev/micro/fuse-button
- https://reactbits.dev/micro/swipe-toast
```

Add this paragraph above the existing MIT + Commons Clause License Condition v1.0 block. Retain the existing copyright line for David Haz and the full permission and restriction text.

```text
Hold Button, Fuse Button and Swipe Toast are adapted for Jojo Usafi's staff admin with local icons, localized labels, keyboard and touch input, pausable countdowns, asynchronous confirmation states and reduced-motion support.
```
