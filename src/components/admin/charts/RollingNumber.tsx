"use client";

import { Counter, type CounterProps } from "../kit/Counter";
import { Crossfade, useChartMotion } from "./motion";
import styles from "./RollingNumber.module.css";

export type RollingNumberProps = Pick<CounterProps,
  "value" | "format" | "srPrefix" | "srSuffix" | "empty" | "emptyLabel" | "className">;

export function RollingNumber(props: RollingNumberProps) {
  const reduced = useChartMotion();
  return <Crossfade id={reduced ? String(props.value) : "digits"}>
    <Counter {...props} className={[styles.number, props.className].filter(Boolean).join(" ")} animate={!reduced}/>
  </Crossfade>;
}
