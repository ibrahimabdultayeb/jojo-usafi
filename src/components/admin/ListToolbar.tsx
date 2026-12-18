"use client";

import { useId, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
export { useListFilter } from "./useListFilter";
import { useLocale } from "@/lib/i18n/client";
import { Icon } from "@/components/ui/Icon";

const narrow = "(max-width: 899px)";
function subscribe(listener: () => void) {
  const media = window.matchMedia(narrow);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function ListToolbar({ children, term, onSearch, label, placeholder, searchRef, options, refined }: {
  children: ReactNode; term: string; onSearch: (term: string) => void; label: string;
  placeholder: string; searchRef?: RefObject<HTMLInputElement | null>; options?: ReactNode; refined?: boolean;
}) {
  const fallback = useRef<HTMLInputElement>(null);
  const input = searchRef ?? fallback;
  const [open, setOpen] = useState(false);
  const id = useId();
  const copy = useLocale().t.adminCatalogue;
  // Match DOM and visual tab order on both layouts.
  const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(narrow).matches, () => false);
  const search = <div key="search" className="admin-order-search">
    <Icon name="search"/>
    <input ref={input} type="search" aria-label={label} placeholder={placeholder}
      value={term} onChange={event => onSearch(event.target.value)}/>
    {term && <button type="button" aria-label={copy.clearSearch} onClick={() => {
      onSearch("");
      input.current?.focus();
    }}><Icon name="close"/></button>}
  </div>;
  const filters = <div key="filters" className="admin-toolbar-filters">
    {children}
    {options && <button className="admin-refine" type="button" aria-expanded={open} aria-controls={id}
      aria-label={copy.refine} title={copy.refine} data-active={refined || undefined}
      onClick={() => setOpen(!open)}><Icon name="settings"/></button>}
  </div>;
  return <>
    <div className="admin-toolbar">{mobile ? [search, filters] : [filters, search]}</div>
    {options && <div id={id} hidden={!open} className="admin-order-filters">{options}</div>}
  </>;
}
