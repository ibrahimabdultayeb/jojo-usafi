"use client";

import { useEffect, useState } from "react";
import { CURRENCY_LABEL, formatDelta, formatPercentValue, formatTsh } from "@/lib/admin/format";
import { rate } from "@/lib/admin/journey";
import { CountTo } from "../motion/CountTo";
import { Reveal } from "../motion/Reveal";
import { useFirstRange } from "./DashboardMotion";
import styles from "./overview.module.css";

const formats = {
  amount: (n: number) => formatTsh(n).slice(CURRENCY_LABEL.length).trim(),
  money: (n: number) => formatTsh(n),
  plain: String,
  margin: (n: number) => formatPercentValue(n / 1000),
  percent: (n: number) => rate(n / 1000),
  share: (n: number) => n.toLocaleString("en-TZ", { maximumFractionDigits: 2 }) + "%",
  delta: (n: number) => formatDelta(n, ""),
  payment: (n: number) => (n / 1000).toLocaleString("en-TZ", { style: "percent", maximumFractionDigits: 1 }),
};

export function Figure({ value, kind, prefix }: { value: number; prefix?: string; kind?: keyof typeof formats }) {
  const scaled = kind === "margin" || kind === "percent" || kind === "payment";
  return <span className={styles.figure}><CountTo value={scaled ? value * 1000 : value} format={prefix ? n => prefix + n.toLocaleString("en-TZ") : kind && formats[kind]}/></span>;
}

// The server-rendered card supplies its exact geometry, including translated text.
// Fade an inert surface above it without adding a row to the layout.
export function CardCover() {
  const initial = useFirstRange();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return <Reveal className={styles.cover} ready={ready || !initial} skeleton={<div className={styles.shape}/>}>{null}</Reveal>;
}

export function CountLabel({ template, values }: { template: string; values: Record<string, number> }) {
  // Keep one text run for the entire translated label so number boundaries
  // retain their original kerning (e.g. "Show all (15)").
  if (values.count != null) {
    const scale = Number.isInteger(values.count) ? 1 : 100;
    return <span className={styles.figure}>
      <CountTo value={values.count * scale} format={n =>
        template.replace("{count}", String(n === values.count * scale ? values.count : n / scale))}/>
    </span>;
  }
  return <span>{template.split(/(\{\w+\})/g).map((part, i) => {
    const token = part.slice(1, -1);
    return i % 2 && Object.hasOwn(values, token)
      ? <Figure key={token + i} kind="plain" value={values[token]}/>
      : part;
  })}</span>;
}
