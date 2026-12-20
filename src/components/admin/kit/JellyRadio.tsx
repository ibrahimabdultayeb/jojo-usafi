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
    <fieldset className={styles.group} disabled={disabled} aria-describedby={errorId}>
      <legend className={styles.label}>{label}</legend>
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
              disabled={item.disabled}
              aria-invalid={error ? true : undefined}
              aria-describedby={errorId}
            />
            <span className={styles.chip}>
              <span className={styles.dot} aria-hidden="true" />
              <span>{item.label}</span>
            </span>
          </label>
        ))}
      </div>
      {error && <p id={errorId} className={styles.error} role="alert">{error}</p>}
    </fieldset>
  );
}
