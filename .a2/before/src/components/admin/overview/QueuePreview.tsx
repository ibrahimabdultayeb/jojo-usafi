"use client";

import { useId, useState, type ReactNode } from "react";
import styles from "./operations.module.css";

export function QueuePreview({ children, count, more, less }: {
  children: ReactNode; count: number; more: string; less: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <>
    <div id={id} className={styles.queue} data-preview={!open}>{children}</div>
    {count > 5 && <button type="button" aria-expanded={open} aria-controls={id}
      className={styles.more} onClick={() => setOpen(!open)}>{open ? less : more}</button>}
  </>;
}
