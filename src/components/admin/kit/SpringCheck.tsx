"use client";

import { useId, type ReactNode } from "react";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import styles from "./forms.module.css";

export interface SpringCheckProps {
  label: ReactNode;
  description?: ReactNode;
  name?: string;
  value?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  required?: boolean;
  onChange?: (checked: boolean) => void;
}

/** React Bits Spring Check with the browser's checkbox and mixed state. */
export function SpringCheck({
  label, description, name, value, checked, defaultChecked, indeterminate = false,
  disabled, required, onChange,
}: SpringCheckProps) {
  const id = useId();
  return (
    <label className={styles.check}>
      <input
        ref={input => { if (input) input.indeterminate = indeterminate; }}
        className={styles.native}
        type="checkbox"
        name={name}
        value={value}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        required={required}
        aria-labelledby={id}
        aria-describedby={description ? `${id}-description` : undefined}
        onChange={event => onChange?.(event.currentTarget.checked)}
      />
      <span className={styles.row}>
        <span className={styles.box} aria-hidden="true">
          <AdminIcon name="check" size={16} className={styles.tick} />
          <AdminIcon name="mixed" size={16} className={styles.dash} />
        </span>
        <span>
          <span id={id} className={styles.label}>{label}</span>
          {description && <span id={`${id}-description`} className={styles.description}>{description}</span>}
        </span>
      </span>
    </label>
  );
}
