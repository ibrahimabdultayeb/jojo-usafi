"use client";

import { RollingNumber } from "@/components/admin/charts/RollingNumber";
import { formatValue, type UnitWords } from "./format";
import type { Unit } from "./scorecard-model";

/** The shared rolling figure, formatted by unit so a server page can pass plain data. */
export function ProgressNumber({ value, unit, words, className }: {
  value: number; unit: Unit; words: UnitWords; className?: string;
}) {
  return <RollingNumber value={value} format={n => formatValue(unit, n, words)} className={className}/>;
}
