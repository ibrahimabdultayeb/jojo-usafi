"use client";

import { useId, useState } from "react";
import { fill } from "@/lib/i18n";
import { useAlerts } from "./AlertProvider";
import { withTopAlert } from "@/lib/admin/alert-state";
import type { BriefingLine } from "@/lib/admin/briefing";
import Link from "@/components/ui/LoadingLink";
import { AdminIcon } from "../kit/AdminIcon";
import styles from "./briefing.module.css";

const glyph = {
  alert: "error", waiting: "toConfirm", progress: "completed", stock: "lowStock", failed: "deliveryFailed",
  deliveries: "outForDelivery", cash: "toCollect", quiet: "check",
} as const;

export function BriefingRows({ lines: base, more, moreOne, less }: {
  lines: BriefingLine[]; more: string; moreOne: string; less: string;
}) {
  const { visible } = useAlerts();
  const lines = withTopAlert(base, visible && visible[0]);
  const id = useId();
  const [open, setOpen] = useState(false);
  if (!lines.length) return null;
  function line({ topic, href, text }: BriefingLine) {
    return <li key={topic}>
      <Link href={href} prefetch={false} className={styles.row}>
        <AdminIcon name={glyph[topic]}/>
        <span>{text}</span>
        <AdminIcon name="arrowRight" size={16}/>
      </Link>
    </li>;
  }
  return <>
    <ul className={styles.list}>{lines.slice(0, 3).map(line)}</ul>
    {lines.length > 3 && <>
      <button type="button" className={styles.toggle} aria-expanded={open}
        aria-controls={id} onClick={() => setOpen(!open)}>
        <span>
          <span aria-hidden={open}>{lines.length === 4 ? moreOne : fill(more, { count: lines.length - 3 })}</span>
          <span aria-hidden={!open}>{less}</span>
        </span>
        <AdminIcon name={open ? "chevronUp" : "chevronDown"} size={16}/>
      </button>
      <div id={id} className={styles.extra} data-expanded={open}>
        <ul>{lines.slice(3).map(line)}</ul>
      </div>
    </>}
  </>;
}
