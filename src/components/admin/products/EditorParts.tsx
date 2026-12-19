"use client";

import type { ReactNode } from "react";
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
export function EditorField({ label, hint, bad, children }: { label: string; hint?: string; bad?: boolean; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint && <span className={bad ? styles.hintBad : styles.hint}>{hint}</span>}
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
      disabled={disabled || busy}
      onClick={() => onChange(!checked)}
      className={styles.switch}
    >
      <span className={styles.switchText}>
        <span className={styles.label}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      {busy ? <Spinner size="medium" /> : (
        <span className={`${styles.switchTrack} ${checked ? styles.switchOn : ""}`}>
          <span className={styles.switchThumb} />
        </span>
      )}
    </button>
  );
}

/** A collapsed section that is still one click away. Native <details>: keyboard and no-JS friendly. */
export function Fold({ title, children, chevron }: { title: string; children: ReactNode; chevron: ReactNode }) {
  return (
    <details className={styles.fold}>
      <summary className={styles.foldSummary}>
        {title}
        <span className={styles.foldChevron}>{chevron}</span>
      </summary>
      <div className={styles.foldBody}>{children}</div>
    </details>
  );
}
