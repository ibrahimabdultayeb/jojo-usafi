import type { ComponentPropsWithoutRef, Key } from "react";
import "./feedback-motion.css";

export function ChartLine({ rangeKey, className = "", ...props }:
  ComponentPropsWithoutRef<"path"> & { rangeKey?: Key }) {
  return <path {...props} key={rangeKey} className={"admin-chart-line " + className}/>;
}

export function ChartBar({ index = 0, style, rangeKey, className = "", ...props }:
  ComponentPropsWithoutRef<"rect"> & { index?: number; rangeKey?: Key }) {
  return <rect {...props} style={{ animationDelay: Math.min(index, 6) * 15 + "ms", ...style }} key={rangeKey} className={"admin-chart-bar " + className}/>;
}
