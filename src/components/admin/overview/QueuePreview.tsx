"use client";

import { Children, createContext, isValidElement, useContext, useId, useState, type ReactNode } from "react";
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import { Collapse } from "../motion/Collapse";
import styles from "./operations.module.css";

const Expanded = createContext(false);

// Keep server-rendered links and table cells on the server side of the boundary.
export function QueueRows({ children, table, className }: {
  children: ReactNode; table?: boolean; className?: string;
}) {
  const open = useContext(Expanded);
  const rows = Children.toArray(children).filter(isValidElement<{ children: ReactNode; className?: string }>);
  function list(items: typeof rows) {
    return <AnimatedRows as={table ? "tbody" : "ul"} items={items} className={className}
      getKey={row => row.key!} rowClassName={row => row.props.className || ""} exit reorder>
      {row => row.props.children}
    </AnimatedRows>;
  }
  // Keep a single table for intrinsic column sizing and header associations.
  if (table) return list(open ? rows : rows.slice(0, 5));
  return <>
    {list(rows.slice(0, 5))}
    {rows.length > 5 && <Collapse open={open} className={styles.extra}>{list(rows.slice(5))}</Collapse>}
  </>;
}

export function QueuePreview({ children, count, more, less }: {
  children: ReactNode; count: number; more: ReactNode; less: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <>
    <div id={id} className={styles.queue}>
      <Expanded.Provider value={open}>{children}</Expanded.Provider>
    </div>
    {count > 5 && <button type="button" aria-expanded={open} aria-controls={id}
      className={styles.more} onClick={() => setOpen(!open)}>{open ? less : more}</button>}
  </>;
}
