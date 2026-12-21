"use client";

import { useEffect, useState } from "react";
import { Segment } from "@/components/admin/kit/Segment";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { useAdminCopy } from "@/components/admin/AdminLocale";
import { readCounting, setCounting, STAFF_DEVICE_KEY, type DeviceCounting as Choice } from "@/lib/analytics/staff-device";
import page from "./StoreSettings.module.css";
import styles from "./DeviceCounting.module.css";

/**
 * Store Settings → This Device (analytics plan S0a, DQ2): whether this browser's
 * visits to the shop count. The choice lives in this browser and saves at once,
 * so it never joins the page's Save bar or its unsaved-changes warning.
 */
export function DeviceCounting({ id }: { id: string }) {
  const t = useAdminCopy().admin.settings;
  // null until mounted: the server cannot know what this browser holds.
  const [choice, setChoice] = useState<Choice | null>(null);
  const [status, setStatus] = useState<{ text: string; failed: boolean } | null>(null);

  useEffect(() => {
    // Unmarked or blocked storage is what the tracker counts.
    const read = () => setChoice(readCounting() ?? "count");
    read();
    const changedElsewhere = (event: StorageEvent) => {
      if (event.key === null || event.key === STAFF_DEVICE_KEY) read();
    };
    window.addEventListener("storage", changedElsewhere);
    return () => window.removeEventListener("storage", changedElsewhere);
  }, []);

  function choose(next: Choice) {
    if (setCounting(next)) {
      setChoice(next);
      setStatus({ text: t.deviceSaved, failed: false });
    } else {
      setStatus({ text: t.deviceBlocked, failed: true });
    }
  }

  return (
    <section className={page.card} id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{t.deviceNav}</h2>
      <p className={page.lead}>{t.deviceBody}</p>
      <div className={page.field}>
        {/* The switch carries the same name for screen readers. */}
        <span className={page.label} aria-hidden="true">{t.deviceLabel}</span>
        <div className={styles.choice}>
          {choice
            ? <Segment label={t.deviceLabel} value={choice} onChange={choose}
                items={[{ value: "skip", label: t.deviceSkip }, { value: "count", label: t.deviceCount }]} />
            : <div className={styles.placeholder} aria-hidden="true" />}
        </div>
        {choice && <p className={page.hint}>{choice === "skip" ? t.deviceSkipHint : t.deviceCountHint}</p>}
        <p className={styles.status} role="status" data-failed={status?.failed || undefined}>
          {status && <><AdminIcon name={status.failed ? "error" : "check"} size={16} />{status.text}</>}
        </p>
      </div>
      <p className={page.note}><AdminIcon name="info" /><span>{t.deviceNote}</span></p>
    </section>
  );
}
