"use client";

// Adapted from React Bits Animated List by David Haz. See THIRD_PARTY_NOTICES.md.
// Reuses its slide/fade poses and spring easing with document scrolling, actual
// links/table rows, capped stagger, and no nested listbox or hidden SSR content.
import { AnimatePresence, motion, useReducedMotion, useIsPresent } from "motion/react";
import { ADMIN_DURATION_MS, ADMIN_EASE, seconds } from "@/components/admin/motion/tokens";
import { Children, useState, type Key, createElement, isValidElement, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { shouldAnimateLayout } from "./listMotion";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";

const SPRING = 'linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)';
// Reuse the storefront curve for keyed entries without changing its CSS easing.
const samples = SPRING.slice(7, -1).split(",").map(Number);
function springEase(progress: number) {
  const position = progress * (samples.length - 1);
  const i = Math.floor(position);
  return samples[i] + ((samples[i + 1] ?? 1) - samples[i]) * (position - i);
}

type ChildrenProps = {
  /** Fade in place inside auto-sized scroll containers. */
  stationary?: boolean;
  navigation?: boolean; fade?: "self" | "parent";
  children: ReactNode; as?: "div" | "ul" | "ol" | "tbody"; className?: string; resetKey?: string; label?: string; "data-qa"?: string; "data-qa-variant"?: string;
};

export function AnimatedList<T>(props: ChildrenProps | ListProps<T>) {
  if ("items" in props) return <Rows {...props} />;
  return <Reveal {...props} />;
}

function Reveal({ children, as = "div", className = "", resetKey = "", label, navigation, fade, stationary = false, ...attributes }: ChildrenProps) {
  const root = useRef<HTMLElement>(null);
  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("a[href]"));
    const current = links.findIndex(link => link === document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const delta = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1
      : (current + delta + links.length) % links.length;
    links[next].focus();
  }

  const count = Children.count(children);
  useLayoutEffect(() => {
    const content = root.current;
    const viewport = fade === "parent" ? content?.parentElement : content;
    if (!fade || !viewport || !content) return;
    function update() {
      if (!viewport) return;
      const { scrollTop, scrollHeight, clientHeight } = viewport;
      const top = scrollTop > 1 ? 12 : 0;
      const bottom = scrollHeight - clientHeight - scrollTop > 1 ? 12 : 0;
      viewport.style.maskImage = top || bottom
        ? `linear-gradient(transparent, black ${top}px, black calc(100% - ${bottom}px), transparent)`
        : "";
    }
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(content);
    viewport.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      viewport.removeEventListener("scroll", update);
      viewport.style.maskImage = "";
    };
  }, [fade, count]);
  const { reduced } = useShowroomMotion();
  const signature = Children.toArray(children).map((child, index) => isValidElement(child) ? child.key ?? index : index).join("|");
  useLayoutEffect(() => {
    const element = root.current;
    if (!element || !element.animate) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || reduced) return;
    const ease = CSS.supports("transition-timing-function", "linear(0, 1)") ? SPRING : "cubic-bezier(.22,1,.36,1)";
    const animations = new Set<Animation>();
    function reveal(node: Element, index: number) {
      if (node.matches(":focus-within")) return;
      const animation = node.animate(stationary ? [{ opacity:0 }, { opacity:1 }] : [
        { opacity:0, transform:"translate3d(0, 14px, 0) scale(.99)" },
        { opacity:1, transform:"translate3d(0, 0, 0) scale(1)" },
      ], {duration:380, delay:Math.min(index, 6) * 22, easing:ease, fill:"backwards"});
      animations.add(animation);
      animation.onfinish = () => animations.delete(animation);
    }
    const observer = new IntersectionObserver(entries => {
      let index = 0;
      for (const entry of entries) if (entry.isIntersecting) { reveal(entry.target, index++); observer.unobserve(entry.target); }
    }, {threshold:0.05});
    Array.from(element.children).forEach(node => observer.observe(node));
    const stop = () => { observer.disconnect(); animations.forEach(animation => animation.cancel()); animations.clear(); };
    // A fast keyboard user must never focus a still-transparent shortcut.
    if (navigation) element.addEventListener("focusin", stop);
    reduce.addEventListener("change", stop);
    return () => { stop(); element.removeEventListener("focusin", stop); reduce.removeEventListener("change", stop); };
  }, [signature, resetKey, reduced, navigation, stationary]);
  return createElement(as, { ...attributes, ref:root, onKeyDown:navigation ? navigate : undefined, className:`animated-list ${className}`, "aria-label":label }, children);
}

type ListProps<T> = {
  as?: "ul" | "tbody";
  exit?: boolean;
  reorder?: boolean;
  items: readonly T[];
  getKey: (item: T) => Key;
  /** Supply row contents (cells for a table). The list owns each li or tr. */
  children: (item: T, index: number) => ReactNode;
  setKey?: Key;
  className?: string;
  rowClassName?: (item: T) => string;
};


function Rows<T>({ as = "ul", items, getKey, children, setKey = "default", exit, reorder,
  className, rowClassName }: ListProps<T>) {
  const reduced = !!useReducedMotion();
  const Group = as === "ul" ? motion.ul : motion.tbody;
  const [previousSet, setPreviousSet] = useState(setKey);
  useLayoutEffect(() => { setPreviousSet(setKey); }, [setKey]);
  const layout = !!reorder && shouldAnimateLayout(items.length, reduced);
  const rows = items.map((item, i) => (
    <PresenceRow key={getKey(item)} as={as} index={i} layout={layout} reduced={reduced}
      className={rowClassName?.(item)}>
      {children(item, i)}
    </PresenceRow>
  ));
  return <AnimatePresence mode="popLayout">
    <Group key={setKey} className={className} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      transition={{ duration: seconds(ADMIN_DURATION_MS.quick) }}
      exit={{ opacity: 0, pointerEvents: "none" }}>
      {exit ? <AnimatePresence propagate initial={previousSet === setKey} mode="popLayout">{rows}</AnimatePresence> : rows}
    </Group>
  </AnimatePresence>;
}

function PresenceRow({ as, layout, reduced, index, className, children, ref }: {
  as: "ul" | "tbody"; layout: boolean; reduced: boolean; index: number;
  className?: string; children: ReactNode; ref?: React.Ref<HTMLLIElement & HTMLTableRowElement>;
}) {
  const present = useIsPresent();
  const focused = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const row = focused.current;
    if (present || !row || (!row.contains(document.activeElement) && document.activeElement !== document.body)) return;
    const siblings = Array.from(row.parentElement?.children ?? []);
    const pos = siblings.indexOf(row);
    const next = [...siblings.slice(pos + 1), ...siblings.slice(0, pos).reverse()]
      .find(node => !node.hasAttribute("inert"));
    next?.querySelector<HTMLElement>("a[href],button:enabled,input:enabled,[tabindex='0']")?.focus({ preventScroll: true });
    focused.current = null;
  }, [present]);
  const Row = as === "ul" ? motion.li : motion.tr;
  const duration = seconds(reduced ? ADMIN_DURATION_MS.quick : ADMIN_DURATION_MS.base);
  return <Row ref={ref}
    onFocus={event => { focused.current = event.currentTarget; }}
    onBlur={event => { if (event.relatedTarget) focused.current = null; }}
    className={className} layout={layout ? "position" : false}
    aria-hidden={!present || undefined} inert={!present || undefined} data-exiting={!present || undefined}
    initial={{ opacity: 0, y: reduced ? 0 : 14 }}
    animate={{ opacity: 1, y: 0, transition: {
      duration: reduced ? duration : 0.38, delay: reduced ? 0 : Math.min(index, 6) * 0.022,
      ease: reduced ? ADMIN_EASE.out : springEase,
    } }}
    transition={{ layout: { duration: 0.24, ease: ADMIN_EASE.out } }}
    exit={{ opacity: 0, ...(reduced ? {} : { scaleY: 0, originY: 0 }),
      transition: { duration, ease: ADMIN_EASE.in } }}>
    {children}
  </Row>;
}
