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
    <GlideSelect className={css.select} size="lg" animateOptions options={choices} ariaLabel={label}
      name={name} value={value} onChange={setValue}/>
  </label>;
}

/**
 * "Split by" on the buying steps (S15). Unlike the filters it acts at once: choosing a
 * dimension opens that split's address (prepared by the server) without moving the page.
 */
export function JourneySplit({ label, active, choices }: {
  label: string; active: string; choices: { value: string; label: string; href: string }[];
}) {
  const router = useRouter();
  const [value, setValue] = useState(active);
  const [pending, start] = useTransition();
  return <label className={css.splitBy} aria-busy={pending}>{label}
    <GlideSelect className={css.select} size="lg" animateOptions ariaLabel={label} name="split-by" value={value}
      options={choices.map(choice => ({ value: choice.value, label: choice.label }))}
      onChange={next => {
        const choice = choices.find(option => option.value === next);
        if (!choice) return;
        setValue(next);
        // Load this exact query on selection. Reusing a different split's cached
        // route can reset scroll even with scroll: false.
        router.prefetch(choice.href);
        start(() => router.push(choice.href, { scroll: false }));
      }}/>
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
