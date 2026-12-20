"use client";

/**
 * Motion for the sign-in screens (ADM-MOTION G3). Calm and quick, motion and feedback only:
 * nothing here changes what is submitted, where anybody is sent, or when.
 *
 *  - AuthCard: the card enters once (fade + --admin-shift rise). Skipped when it arrives
 *    inside a cross-fade, so a screen switch never dips to empty.
 *  - AuthLink: moving between sign-in screens cross-fades (View Transitions) and holds the
 *    old card on screen until the new one has rendered, so the workspace loader never flashes.
 *  - AuthSubmit: busy → done / failed on the existing button; same size, focus kept.
 *  - MessageSlot / AuthSubtitle: an error takes the place of text that is already there
 *    (help, hint or subtitle), so the form below it never moves.
 *  - AuthStack: cross-fades between states (form → "check your email", checking → form…)
 *    and glides its height, so the card re-centres smoothly and settles at its usual size.
 */

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { PendingContent } from "@/components/ui/Loader";
import { FeedbackContext } from "@/components/admin/motion/copy";
import { ADMIN_DURATION_MS, ADMIN_EASE } from "@/components/admin/motion/tokens";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------ card entrance */

/** True while a cross-fade between sign-in screens is running. */
let crossFading = false;

export function AuthCard({ children }: { children: ReactNode }) {
  // Decided once, at first render: a card that arrives inside a cross-fade does not enter again.
  const [enter] = useState(() => !crossFading);
  return <div className="admin-auth-card" data-enter={enter ? undefined : "false"}>{children}</div>;
}

type TransitionDocument = Document & { startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> } };

/** A link between sign-in screens that cross-fades instead of flashing the workspace loader. */
export function AuthLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    const doc = document as TransitionDocument;
    if (!doc.startViewTransition || event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const before = document.querySelector(".admin-auth-card");
    crossFading = true;
    const transition = doc.startViewTransition(() => new Promise<void>((resolve) => {
      const finish = () => { observer.disconnect(); clearTimeout(timer); resolve(); };
      const observer = new MutationObserver(() => {
        const card = document.querySelector(".admin-auth-card");
        if (card && card !== before) finish();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      // A slow server: stop holding the old screen and let the normal loader and entrance run.
      const timer = setTimeout(() => { crossFading = false; finish(); }, 1500);
      router.push(href);
    }));
    transition.finished.finally(() => { crossFading = false; });
  }
  return <Link href={href} className={className} onClick={onClick}>{children}</Link>;
}

/* ------------------------------------------------------------ submit button */

export type AuthResult = "done" | "failed" | null;

/** Holds a result for --admin-dur-done after each new attempt (`resultKey` changes per attempt). */
function useHeldResult(result: AuthResult, resultKey: unknown) {
  const [expired, setExpired] = useState<unknown>(null);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setExpired(resultKey), ADMIN_DURATION_MS.done);
    return () => clearTimeout(timer);
  }, [result, resultKey]);
  return result && expired !== resultKey ? result : null;
}

export function AuthSubmit({ label, pending, result = null, resultKey, className = "admin-auth-submit", qaAnchor, hold = false }: {
  label: ReactNode;
  pending: boolean;
  result?: AuthResult;
  resultKey?: unknown;
  className?: string;
  qaAnchor?: string;
  /** Keep the result showing (the button is leaving with its screen). */
  hold?: boolean;
}) {
  const copy = useContext(FeedbackContext);
  const labelId = useId();
  const held = useHeldResult(result, resultKey);
  const shown = hold ? result : held;
  const state = pending ? "busy" : shown ?? "idle";
  return (
    <button type="submit" disabled={pending} aria-busy={pending} aria-labelledby={labelId}
      data-qa-anchor={qaAnchor} data-auth-feedback={state} className={className}>
      <span id={labelId} className="contents"><PendingContent pending={pending}>{label}</PendingContent></span>
      {(state === "done" || state === "failed") && (
        <span key={String(resultKey)} aria-hidden="true" className="admin-auth-feedback">
          <AdminIcon name={state === "done" ? "success" : "error"} />
        </span>
      )}
      <span className="sr-only" aria-live="polite">{state === "done" || state === "failed" ? copy[state] : ""}</span>
    </button>
  );
}

/* ------------------------------------------------------------ message slots */

/**
 * An error shown in place of `children` (help or hint text that is already on screen).
 * The two share one grid cell, so the cell is as tall as the taller of the two and the
 * form above never moves.
 */
export function MessageSlot({ id, message, attempt, className = "", children }: {
  id: string;
  message: string | null;
  attempt: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`admin-auth-slot ${className}`} data-error={message ? "" : undefined}>
      {children}
      <p key={attempt} id={id} role="alert" className="admin-auth-slot-error">{message}</p>
    </div>
  );
}

type Messages = { message: string | null; attempt: number; say: (message: string | null) => void };
const MessageContext = createContext<Messages>({ message: null, attempt: 0, say: () => {} });

/** Lets a form show its error in the panel's subtitle line. Renders no element of its own. */
export function AuthMessages({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<{ message: string | null; attempt: number }>({ message: null, attempt: 0 });
  const say = useCallback((message: string | null) =>
    setShown((previous) => ({ message, attempt: message ? previous.attempt + 1 : previous.attempt })), []);
  const value = useMemo(() => ({ ...shown, say }), [shown, say]);
  return <MessageContext.Provider value={value}>{children}</MessageContext.Provider>;
}

export const useAuthMessage = () => useContext(MessageContext).say;

export function AuthSubtitle({ text }: { text: string }) {
  const { message, attempt } = useContext(MessageContext);
  return (
    <MessageSlot id="admin-auth-message" message={message} attempt={attempt}>
      <p className="admin-auth-subtitle">{text}</p>
    </MessageSlot>
  );
}

/* ------------------------------------------------------------ state swaps */

const HEIGHT_GLIDE = "admin-auth-stack-height";

/** The height on screen right now: mid-glide that is the glide's value, otherwise the last settled one. */
function onScreenHeight(stack: HTMLElement, settled: number) {
  const gliding = stack.getAnimations().some((animation) => animation.id === HEIGHT_GLIDE && animation.playState === "running");
  return gliding ? stack.getBoundingClientRect().height : settled;
}

/** Glides the stack from `from` to the height its layers give it now. Returns that height. */
function glideHeight(stack: HTMLElement, from: number) {
  for (const animation of stack.getAnimations()) if (animation.id === HEIGHT_GLIDE) animation.cancel();
  const to = stack.offsetHeight;
  if (Math.abs(to - from) >= 1 && !reducedMotion()) {
    // Clipped while it grows, so the arriving layer never spills over what sits below the stack.
    const glide = stack.animate([{ height: `${from}px`, overflow: "clip" }, { height: `${to}px`, overflow: "clip" }], {
      duration: ADMIN_DURATION_MS.slow, easing: `cubic-bezier(${ADMIN_EASE.out.join(",")})`,
    });
    glide.id = HEIGHT_GLIDE;
    // Its own layer only while it glides. Dropping the layer when the last glide ends repaints the
    // settled contents, so they are drawn exactly as before; without it the glide's final sub-pixel
    // step could be left unpainted (measured: 1 px edges off in about a third of loads).
    stack.style.willChange = "transform";
    const release = () => {
      if (!stack.getAnimations().some((animation) => animation.id === HEIGHT_GLIDE)) stack.style.willChange = "";
    };
    glide.addEventListener("finish", release);
    glide.addEventListener("cancel", release);
  }
  return to;
}

/**
 * Stacks its children (Appear layers) in one cell so one state cross-fades into the next.
 * While both layers are present the cell is as tall as the taller one; once the leaving layer
 * has gone it takes the new layer's height. Each change of height glides (--admin-dur-slow),
 * so the card re-centres smoothly and whatever sits below the stack moves with it, and the
 * settled card is exactly the size it always was. Less motion: the height changes at once.
 */
export function AuthStack({ view, children }: { view: string; children: ReactNode }) {
  const node = useRef<HTMLDivElement>(null);
  const shown = useRef<{ view: string; height: number } | null>(null);

  useLayoutEffect(() => {
    const stack = node.current;
    if (!stack) return;
    const previous = shown.current;
    if (previous && previous.view !== view) {
      shown.current = { view, height: glideHeight(stack, onScreenHeight(stack, previous.height)) };
    } else if (!previous || !stack.getAnimations().some((animation) => animation.id === HEIGHT_GLIDE)) {
      shown.current = { view, height: stack.offsetHeight };
    }
  });

  // The leaving layer removes itself when its fade ends (Appear); the stack may then get shorter.
  useEffect(() => {
    const stack = node.current;
    if (!stack) return;
    const observer = new MutationObserver(() => {
      const settled = shown.current;
      if (settled) shown.current = { ...settled, height: glideHeight(stack, onScreenHeight(stack, settled.height)) };
    });
    observer.observe(stack, { childList: true });
    return () => observer.disconnect();
  }, []);

  return <div ref={node} className="admin-auth-stack">{children}</div>;
}
