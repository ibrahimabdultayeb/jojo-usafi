"use client";

import { useState, type ReactNode } from "react";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { Collapse } from "../motion/Collapse";
import { Appear } from "../motion/Appear";
import { Spinner } from "@/components/ui/Spinner";
import styles from "./productEditor.module.css";

/** A card with a clear title, used for the four primary groups. */
export function EditorCard({ id, title, sub, children }: { id?: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} className={styles.card} aria-labelledby={id ? `${id}-title` : undefined}>
      <div className={styles.cardHead}>
        <h2 id={id ? `${id}-title` : undefined} className={styles.cardTitle}>{title}</h2>
        {sub && <p className={styles.cardSub}>{sub}</p>}
      </div>
      {children}
    </section>
  );
}

/** Label above the input, helper text underneath. One look for every field. */
export function EditorField({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint && <div className={styles.hintSlot}>
        <span className={styles.hint} aria-hidden={!!error}>{hint}</span>
        <Appear show={!!error} className={styles.hintBad} from="none">
          <span role="alert">{error}</span>
        </Appear>
      </div>}
    </label>
  );
}

/** A switch row. Same behaviour as the admin Toggle, with the editor's spacing and readable hint. */
export function EditorSwitch({ label, hint, checked, onChange, disabled, busy }: {
  label: string; hint?: string; checked: boolean; onChange: (next: boolean) => void; disabled?: boolean; busy?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-busy={busy}
      disabled={disabled && !busy}
      aria-disabled={busy || disabled}
      onClick={() => { if (!busy && !disabled) onChange(!checked); }}
      className={styles.switch}
    >
      <span className={styles.switchText}>
        <span className={styles.label}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>

      <span className={`${styles.switchTrack} ${checked ? styles.switchOn : ""}`}>
        <span className={styles.switchThumb} />
        {busy && <span className={styles.switchBusy}><Spinner /></span>}
      </span>
    </button>
  );
}

export function Fold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.fold} data-open={open}>
      <button className={styles.foldSummary} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <span className={styles.foldChevron}><AdminIcon name="chevronDown" size={16} /></span>
      </button>
      <Collapse open={open}><div className={styles.foldBody}>{children}</div></Collapse>
    </div>
  );
}
