"use client";

import { useState, useLayoutEffect, type Key, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { shouldAnimateLayout } from "./feedback";
import { ADMIN_DURATION_MS, ADMIN_EASE, ADMIN_SHIFT_PX, seconds, staggerDelay } from "./tokens";
import "./feedback-motion.css";

type ListProps<T> = {
  as?: "ul" | "tbody";
  items: readonly T[];
  getKey: (item: T) => Key;
  /** Supply row contents (cells for a table). The list owns each li or tr. */
  children: (item: T, index: number) => ReactNode;
  setKey?: Key;
  className?: string;
  rowClassName?: (item: T) => string;
};

export function AnimatedList<T>({ as = "ul", items, getKey, children, setKey = "default",
  className, rowClassName }: ListProps<T>) {
  const reduced = !!useReducedMotion();
  const Group = as === "ul" ? motion.ul : motion.tbody;
  const Row = as === "ul" ? motion.li : motion.tr;
  const [previousSet, setPreviousSet] = useState(setKey);
  useLayoutEffect(() => { setPreviousSet(setKey); }, [setKey]);
  const layout = shouldAnimateLayout(items.length, reduced);
  const enter = { duration: seconds(reduced ? 0 : ADMIN_DURATION_MS.base), ease: ADMIN_EASE.out };
  const leave = { duration: seconds(reduced ? 0 : ADMIN_DURATION_MS.exit), ease: ADMIN_EASE.in };
  return <AnimatePresence mode="popLayout">
    <Group key={setKey} className={className} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      transition={enter} exit={{ opacity: 0, pointerEvents: "none", transition: leave }}>
      <AnimatePresence initial={previousSet === setKey} mode={layout && as === "tbody" ? "popLayout" : "sync"}>
        {items.map((item, i) => (
          <Row key={getKey(item)} className={rowClassName?.(item)}
            layout={layout ? "position" : false}
            initial={{ opacity: 0, y: reduced ? 0 : ADMIN_SHIFT_PX }}
            animate={{ opacity: 1, y: 0, transition: { ...enter, delay: seconds(staggerDelay(i, reduced)) } }}
            transition={{ layout: { ...enter, ease: ADMIN_EASE.inOut } }}
            exit={{ opacity: 0, height: 0, overflow: "hidden", pointerEvents: "none",
              // Cells have intrinsic minimum heights. Fold their paint too.
              ...(as === "tbody" && !reduced ? { scaleY: 0, originY: 0 } : {}), transition: leave }}>
            {children(item, i)}
          </Row>
        ))}
      </AnimatePresence>
    </Group>
  </AnimatePresence>;
}
