import type { ComponentPropsWithoutRef, Key } from "react";
import "./feedback-motion.css";

export function ChartLine({ rangeKey, className = "", ...props }:
  ComponentPropsWithoutRef<"path"> & { rangeKey?: Key }) {
  return <path {...props} key={rangeKey} pathLength={1} className={"admin-chart-line " + className}/>;
}

export function ChartBar({ rangeKey, className = "", ...props }:
  ComponentPropsWithoutRef<"rect"> & { rangeKey?: Key }) {
  return <rect {...props} key={rangeKey} className={"admin-chart-bar " + className}/>;
}
