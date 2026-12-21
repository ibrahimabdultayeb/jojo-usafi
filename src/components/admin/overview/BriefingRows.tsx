"use client";

import { useId, useState } from "react";
import type { BriefingLine } from "@/lib/admin/briefing";
import Link from "@/components/ui/LoadingLink";
import { AdminIcon } from "../kit/AdminIcon";
import styles from "./briefing.module.css";

const glyph = {
  waiting: "toConfirm", progress: "completed", stock: "lowStock", failed: "deliveryFailed",
  deliveries: "outForDelivery", cash: "toCollect", quiet: "check",
} as const;

export function BriefingRows({ lines, more, less }: { lines: BriefingLine[]; more: string; less: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <>
    <ul id={id} className={styles.list} data-expanded={open}>
      {lines.map(({ topic, href, text }) => <li key={topic}>
        <Link href={href} prefetch={false} className={styles.row}>
          <AdminIcon name={glyph[topic]}/>
          <span>{text}</span>
          <AdminIcon name="arrowRight" size={16}/>
        </Link>
      </li>)}
    </ul>
    {lines.length > 3 && <button type="button" className={styles.toggle} aria-expanded={open}
      aria-controls={id} onClick={() => setOpen(!open)}>
      {open ? less : more}<AdminIcon name={open ? "chevronUp" : "chevronDown"} size={16}/>
    </button>}
  </>;
}
