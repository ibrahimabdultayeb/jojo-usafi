"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/lib/i18n";
import { fill } from "@/lib/i18n";
import Link from "@/components/ui/LoadingLink";
import { AdminIcon } from "../kit/AdminIcon";
import { useAlerts } from "./AlertProvider";
import { QueuePreview, QueueRows } from "./QueuePreview";
import styles from "./alerts.module.css";
import weekly from "./weekly.module.css";

const glyph = {
  out_of_stock: "outOfStock", running_out: "lowStock", waiting: "toConfirm", conversion: "website",
  zone: "deliveryFailed", issue: "orderIssues", search: "search", tracking: "error",
} as const;

export function AlertCard({ t, retry }: { t: Dictionary["adminOverview"]["alerts"]; retry: ReactNode }) {
  const { visible, hasDismissed, dismiss, dismissAll, restore } = useAlerts();
  const count = visible?.length ?? 0;
  return <section className={weekly.panel + " " + styles.card} aria-labelledby="overview-alerts">
    <div className={weekly.header}>
      <h2 id="overview-alerts" aria-live="polite">{t.title}{visible && " (" + count + ")"}</h2>
      <div className={styles.controls}>
        {hasDismissed && <button type="button" onClick={restore}><AdminIcon name="undo" size={16}/>{t.restore}</button>}
        {count > 1 && <button type="button" onClick={dismissAll}>{t.dismissAll}</button>}
      </div>
    </div>
    {!visible ? retry : !count ? <p className={styles.empty}>
      <AdminIcon name={hasDismissed ? "info" : "check"} size={20}/>{hasDismissed ? t.hidden : t.quiet}
    </p> : <QueuePreview count={count} more={fill(t.more, { count })} less={t.less}>
      <QueueRows className={styles.list}>
        {visible.map(({ severity, id, text, href, action, kind }) => <li key={id} className={styles.row}>
          <span className={styles.icon} data-level={severity}>
            <AdminIcon name={glyph[kind]} size={20}/><span className="sr-only">{t[severity]}</span>
          </span>
          <span className={styles.message}>{text}</span>
          {href ? <Link className={styles.action} href={href} prefetch={false}>
            {action}<AdminIcon name="arrowRight" size={16}/>
          </Link> : <span className={styles.note}>{action}</span>}
          <button type="button" className={styles.dismiss} title={t.dismiss}
            aria-label={t.dismiss + " · " + text} onClick={() => dismiss(id)}>
            <AdminIcon name="close" size={20}/>
          </button>
        </li>)}
      </QueueRows>
    </QueuePreview>}
  </section>;
}
