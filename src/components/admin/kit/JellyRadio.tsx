"use client";

import { useId, type ReactNode } from "react";
import styles from "./forms.module.css";

export interface JellyRadioProps {
  label: ReactNode;
  items: readonly { value: string; label: ReactNode; disabled?: boolean }[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
}

/**
 * React Bits Jelly Radio. Keep the swell within each wrapping chip.
 * Same-name native radios own focus, arrow navigation and Space.
 */
export function JellyRadio({
  label, items, name, value, defaultValue, onChange, required, disabled, error,
}: JellyRadioProps) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={styles.group} role="radiogroup" aria-labelledby={id}
      aria-describedby={errorId} aria-invalid={error ? true : undefined}
      aria-disabled={disabled} aria-required={required}>
      <span id={id} className={styles.label}>{label}</span>
      <div className={styles.options}>
        {items.map(item => (
          <label key={item.value} className={styles.option}>
            <input
              className={styles.native}
              type="radio"
              name={name ?? id}
              value={item.value}
              checked={value === undefined ? undefined : item.value === value}
              defaultChecked={value === undefined ? item.value === defaultValue : undefined}
              onChange={() => onChange?.(item.value)}
              required={required}
              disabled={disabled || item.disabled}
            />
            <span className={styles.chip}>
              <span className={styles.dot} aria-hidden="true" />
              <span>{item.label}</span>
            </span>
          </label>
        ))}
      </div>
      {error && <p id={errorId} className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
