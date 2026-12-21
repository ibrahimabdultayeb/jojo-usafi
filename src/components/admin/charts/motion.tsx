"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import styles from "./motion.module.css";

const media = "(prefers-reduced-motion: reduce)";
const subscribe = (update: () => void) => {
  const query = window.matchMedia(media);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
};
const reduced = () => window.matchMedia(media).matches;
const server = () => false;

export const travel = { duration: .39, ease: [.23, .82, .27, 1] as const };
export const fade = { duration: .12, ease: "linear" as const };

export function useChartMotion() {
  return useSyncExternalStore(subscribe, reduced, server);
}

function Layer({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  return <motion.span className={styles.layer} aria-hidden={!present} inert={!present}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
    {children}
  </motion.span>;
}

// Key the artwork only. Sliders, pointer capture and live regions stay mounted.
// A stable key preserves Motion's in-flight interpolation in full motion.
export function Crossfade({ id, children }: { id: string | number; children: ReactNode }) {
  return <span className={styles.stack}>
    <AnimatePresence initial={false}><Layer key={id}>{children}</Layer></AnimatePresence>
  </span>;
}
