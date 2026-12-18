"use client";

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
export { useListFilter } from "./useListFilter";
import { useLocale } from "@/lib/i18n/client";
import { Icon } from "@/components/ui/Icon";

const narrow = "(max-width: 899px)";
function subscribe(listener: () => void) {
  const media = window.matchMedia(narrow);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function FilterStrip({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [end, setEnd] = useState(false);
  const copy = useLocale().t.adminCatalogue;

  useLayoutEffect(() => {
    const wrapper = host.current!;
    const strip = wrapper.querySelector<HTMLElement>(".filter-tabs-scroll")!;
    const group = strip.querySelector<HTMLElement>('[role="radiogroup"]')!;
    const measure = () => {
      // Measure the full slot so adding the button cannot cause a resize loop.
      setOverflow(group.offsetWidth > wrapper.clientWidth);
      setEnd(strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1);
    };
    const observer = new ResizeObserver(measure);
    for (const element of [wrapper, strip, group]) observer.observe(element);
    strip.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      strip.removeEventListener("scroll", measure);
    };
  }, []);

  function advance() {
    const strip = host.current!.querySelector<HTMLElement>(".filter-tabs-scroll")!;
    strip.scrollLeft = end ? 0 : strip.scrollLeft + Math.max(44, strip.clientWidth - 64);
  }
  return <div className="admin-filter-strip" ref={host}>
    {children}
    {overflow && <button type="button" className="admin-refine" onClick={advance}
      aria-label={end ? copy.firstFilters : copy.moreFilters} title={end ? copy.firstFilters : copy.moreFilters}>
      <Icon name="chevronRight" className={end ? "rotate-180" : ""}/>
    </button>}
  </div>;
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
    <FilterStrip>{children}</FilterStrip>
    {options && <button className="admin-refine" type="button" aria-expanded={open} aria-controls={id}
      aria-label={copy.refine} title={copy.refine} data-active={refined || undefined}
      onClick={() => setOpen(!open)}><Icon name="settings"/></button>}
  </div>;
  return <>
    <div className="admin-toolbar">{mobile ? [search, filters] : [filters, search]}</div>
    {options && <div id={id} hidden={!open} className="admin-order-filters">{options}</div>}
  </>;
}
