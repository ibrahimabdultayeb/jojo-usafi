import type { ReactNode } from "react";
import "./layout-motion.css";

export function Collapse({ open, children, className = "" }: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  return <div className={`admin-collapse ${className}`} inert={!open} data-open={open}>
    <div>{children}</div>
  </div>;
}
