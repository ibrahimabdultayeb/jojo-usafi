"use client";

// Adapted from React Bits Animated List by David Haz. See THIRD_PARTY_NOTICES.md.
// Staff lists fade new rows in place. Storefront lists keep their own entrance.
import { AnimatePresence, motion, useReducedMotion, useIsPresent } from "motion/react";
import { ADMIN_DURATION_MS, ADMIN_EASE, seconds } from "@/components/admin/motion/tokens";
import { type Key, useLayoutEffect, useRef, type ReactNode } from "react";
import { observeRows, shouldAnimateLayout } from "@/components/ui/listMotion";

type ListProps<T> = {
  as?: "ul" | "tbody";
  fade?: "self" | "parent";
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


export function AnimatedRows<T>({ as = "ul", items, getKey, children, setKey = "default", exit, reorder, fade,
  className, rowClassName }: ListProps<T>) {
  const reduced = !!useReducedMotion();
  const Group = as === "ul" ? motion.ul : motion.tbody;
  const root = useRef<HTMLUListElement & HTMLTableSectionElement>(null);
  useLayoutEffect(() => {
    if (root.current) return observeRows(root.current, fade);
  }, [as, setKey, fade]);
  const layout = !!reorder && shouldAnimateLayout(items.length, reduced);
  const rows = items.map((item, i) => (
    <PresenceRow key={getKey(item)} as={as} layout={layout} reduced={reduced}
      className={rowClassName?.(item)}>
      {children(item, i)}
    </PresenceRow>
  ));
  return <AnimatePresence mode="popLayout">
    <Group key={setKey} ref={root} className={className} initial={false} animate={{ opacity: 1 }}
      transition={{ duration: seconds(ADMIN_DURATION_MS.quick) }}
      exit={{ opacity: 0, pointerEvents: "none" }}>
      {exit ? <AnimatePresence propagate initial={false} mode="popLayout">{rows}</AnimatePresence> : rows}
    </Group>
  </AnimatePresence>;
}

function PresenceRow({ as, layout, reduced, className, children, ref }: {
  as: "ul" | "tbody"; layout: boolean; reduced: boolean;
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
    initial={false} animate={{ opacity: 1, scaleY: 1 }}
    transition={{ layout: { duration: 0.24, ease: ADMIN_EASE.out } }}
    exit={{ opacity: 0, ...(reduced ? {} : { scaleY: 0, originY: 0 }),
      transition: { duration, ease: ADMIN_EASE.in } }}>
    {children}
  </Row>;
}
