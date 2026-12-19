"use client";

// React Bits Star Border (David Haz), adapted to a CSS perimeter path.
// React 19 passes ref through the polymorphic props to the actual control.
import { useEffect, useRef, type ComponentPropsWithRef, type ElementType, type ReactNode } from "react";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";
import "./StarBorder.css";

export type StarBorderProps<T extends ElementType = "button"> = {
  as?: T;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
} & Omit<ComponentPropsWithRef<T>, "as" | "children" | "className" | "disabled">;

export function StarBorder<T extends ElementType = "button">({
  as, children, className = "", disabled, ...props
}: StarBorderProps<T>) {
  const Control: ElementType = as ?? "button";
  const light = useRef<HTMLSpanElement>(null);
  const { reduced } = useShowroomMotion();
  useEffect(() => {
    const node = light.current;
    if (!node || reduced || disabled || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      node.toggleAttribute("data-running", entry.isIntersecting);
    });
    observer.observe(node);
    return () => { observer.disconnect(); node.removeAttribute("data-running"); };
  }, [disabled, reduced]);

  const state = Control === "button" ? { disabled } : disabled ? {
    "aria-disabled": true, tabIndex: -1,
    onClick: (event: React.MouseEvent) => event.preventDefault(),
  } : {};
  return <Control {...props} {...state} className={`star-border relative isolate inline-flex items-center justify-center rounded-full text-white ${className}`}>
    <span className="star-track" ref={light} aria-hidden="true" />
    {children}
  </Control>;
}
