"use client";
import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes } from "react";
import { PendingContent } from "./Loader";
export function SubmitButton({ children, disabled, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return <button {...props} type="submit" disabled={disabled || pending} aria-busy={pending} className={`inline-flex items-center justify-center gap-2 ${className}`}><PendingContent pending={pending}>{children}</PendingContent></button>;
}
