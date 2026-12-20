"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import GlideSelect from "@/components/ui/GlideSelect";
import css from "./journey.module.css";

export function JourneySelect({ name, label, active, choices }: {
  name: string; label: string; active: string; choices: { value: string; label: string }[];
}) {
  const [value, setValue] = useState(active);
  return <label>{label}
    <GlideSelect className={css.select} animateOptions options={choices} ariaLabel={label}
      name={name} value={value} onChange={setValue}/>
  </label>;
}

export function JourneyForm({ action, children }: { action: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <form className={css.form} method="get" action={action} aria-busy={pending} onSubmit={event => {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => params.append(key, String(value)));
    start(() => router.push(action + "?" + params, { scroll: false }));
  }}>{children}</form>;
}
