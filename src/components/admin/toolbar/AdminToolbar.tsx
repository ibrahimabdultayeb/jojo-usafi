"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import GlideSelect from "@/components/ui/GlideSelect";
import { pageSizes } from "./model";
import { NumberedPager, PagedResults, type PagedResultsProps } from "./Paging";
import { Segment } from "../kit/Segment";
import { GlideIndicator } from "../motion/GlideIndicator";
import { Appear } from "../motion/Appear";
import { Sheet } from "../ui";
import { AdminIcon } from "../kit/AdminIcon";
import { useToolbarCopy, type AdminList } from "./useAdminList";
import styles from "./AdminToolbar.module.css";
import "./lists-motion.css";

type Chip = { label: string; key: string; remove: () => void };
type ShownChip = Chip & { show: boolean };

/** Phones and small tablets get the filter choices in the shared bottom Sheet. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = matchMedia("(max-width: 819.98px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}

/**
 * Keeps a just-removed chip rendered (show=false) so Appear can fade it out in
 * place; it is dropped on the next change. Chips keep their original order.
 */
function useChipPresence(chips: Chip[]): ShownChip[] {
  const signature = chips.map(chip => chip.key).join("|");
  const [state, setState] = useState(() => ({ signature, order: chips, leaving: new Set<string>() }));
  if (state.signature !== signature) {
    const now = new Set(chips.map(chip => chip.key));
    // Chips live last time and gone now fade out; chips that already faded are dropped.
    const kept = state.order.filter(chip => now.has(chip.key) || !state.leaving.has(chip.key));
    const added = chips.filter(chip => !kept.some(old => old.key === chip.key));
    setState({ signature, order: [...kept, ...added],
      leaving: new Set(kept.filter(chip => !now.has(chip.key)).map(chip => chip.key)) });
  }
  return state.order.map(chip => {
    const live = chips.find(current => current.key === chip.key);
    return live ? { ...live, show: true } : { ...chip, show: false };
  });
}

export function AdminToolbar({ list, label, segmentedSort }: { list: AdminList; label: string; segmentedSort?: boolean }) {
  const { adminToolbar: t, adminCatalogue } = useToolbarCopy();
  const narrow = useNarrow();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(list.q);
  useEffect(() => {
    setDraft(list.q);
    return () => clearTimeout(timer.current);
  }, [list.q]);

  function search(value: string, delay = false) {
    setDraft(value);
    clearTimeout(timer.current);
    if (delay && value) timer.current = window.setTimeout(() => list.change({ q: value }), 180);
    else list.change({ q: value });
  }

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open || narrow || !panel.current) return;
    const node = panel.current;
    node.scrollTop = 0;
    // Leave room for the fixed mobile navigation on short screens.
    if (node.getBoundingClientRect().bottom > window.innerHeight - 80) {
      trigger.current?.closest("[data-admin-toolbar]")?.scrollIntoView({block:"start",behavior:"instant"});
    }
    node.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    function outside(event: PointerEvent) {
      const target = event.target as Node;
      if (!node.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open, narrow]);

  /** Inside the Sheet, arrows move between choices; the Sheet owns Tab and Escape. */
  function arrows(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    const target = event.target as HTMLInputElement;
    if (target.type === "radio" || target.getAttribute("role") === "radio") return;
    event.preventDefault();
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not([tabindex='-1']),input"));
    const step = ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1;
    nodes[(nodes.indexOf(target) + step + nodes.length) % nodes.length]?.focus();
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    const tab = event.key === "Tab";
    if (!tab && !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    const target = event.target as HTMLInputElement;
    if (!tab && (target.type === "radio" || target.getAttribute("role") === "radio")) return;
    event.preventDefault();
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      tab ? "button:not([tabindex='-1']),input[type=checkbox],input:checked" : "button:not([tabindex='-1']),input",
    ));
    const step = (tab ? event.shiftKey : ["ArrowUp","ArrowLeft"].includes(event.key)) ? -1 : 1;
    nodes[(nodes.indexOf(target) + step + nodes.length) % nodes.length]?.focus();
  }

  const chips: Chip[] = list.facets.flatMap(f => f.options.filter(o => list.selected[f.key].includes(o.value))
    .map(o => ({ label: o.label, key: f.key + ":" + o.value, remove: () => list.toggle(f.key, o.value) })));
  for (const scope of list.scopes) chips.push({
    label: scope.label, key: scope.keys.join(":"),
    remove: () => list.change(Object.fromEntries(scope.keys.map(k => [k, ""]))),
  });
  const count = chips.length;
  if (list.sort !== list.sorts[0].value) chips.push({
    label: list.sorts.find(s => s.value === list.sort)!.label, key: "sort", remove: () => list.change({ sort: "" }),
  });
  const shown = useChipPresence(chips);

  const choices = <>
    {list.facets.map(f => f.options.length > 0 && <fieldset key={f.key}>
      <legend>{f.label}</legend>
      <div className={styles.choices}>{f.options.map(o => <label key={o.value}>
        <input type="checkbox" checked={list.selected[f.key].includes(o.value)}
          onChange={() => list.toggle(f.key, o.value)}/>{o.label}
      </label>)}</div>
    </fieldset>)}
    <fieldset>
      <legend>{t.sort}</legend>
      {segmentedSort ? <div className={styles.segmentSort}>
        <Segment label={t.sort} size="sm" items={list.sorts} value={list.sort}
          onChange={sort => list.change({ sort: sort === list.sorts[0].value ? "" : sort })}/>
      </div> : <div className={styles.choices + " admin-sort-glide"}>
        <GlideIndicator active={list.sort} selector="label:has(:checked)" />
        {list.sorts.map((o,i) => <label key={o.value}>
        <input type="radio" name={id} checked={list.sort === o.value}
          onChange={() => list.change({ sort: i ? o.value : "" })}/>{o.label}
      </label>)}</div>}
    </fieldset>
  </>;

  return <div className={segmentedSort ? styles.root + " " + styles.segmented : styles.root} data-admin-toolbar="">
    <div className={list.paging ? styles.controls : undefined}>
    <div className={styles.bar}>
      <label className={styles.search}>
        <AdminIcon name="search" />
        <input ref={input} type="search" aria-label={label} placeholder={label} value={draft}
          onChange={e => search(e.target.value, true)}
          onBlur={() => { if (draft !== list.q) search(draft); }}
          onKeyDown={e => { if (e.key === "Enter") search(draft); }} />
      </label>
      {draft && <button className={styles.erase} type="button" aria-label={adminCatalogue.clearSearch}
        onClick={() => { search(""); input.current?.focus(); }}><AdminIcon name="close"/></button>}
      <button ref={trigger} type="button" className={styles.trigger} aria-haspopup="dialog" aria-controls={narrow ? undefined : id}
        aria-expanded={open} aria-label={count ? t.filters + " (" + count + ")" : t.filters}
        onClick={() => setOpen(!open)}>
        <AdminIcon name="filter"/>{count > 0 && <span>{count}</span>}
      </button>
      {narrow ? <Sheet open={open} onClose={close} title={t.filters}>
        <div className={`${styles.root} ${styles.sheetBody}`} onKeyDown={arrows}>
          <div className={styles.head}><button type="button" onClick={list.clear}>{t.clear}</button></div>
          {choices}
        </div>
      </Sheet> : <div ref={panel} role="dialog" aria-label={t.filters} id={id} inert={!open}
        className={styles.panel} data-open={open} onKeyDown={navigate}>
        <div className={styles.head}>
          <strong>{t.filters}</strong>
          <button type="button" onClick={list.clear}>{t.clear}</button>
          <button type="button" aria-label={t.close} onClick={close}><AdminIcon name="close"/></button>
        </div>
        {choices}
      </div>}
    </div>
    <ListPreferences list={list}/>
    </div>
    {/* The row's space opens and closes smoothly, so the pager glides instead of jumping. */}
    <div className={styles.chipSpace} data-open={chips.length > 0}><div>
      <Appear show={chips.length > 0} from="top">
        <div className={styles.chips}>
          {shown.map(chip => <Appear key={chip.key} show={chip.show} from="none" className="admin-chip-appear">
            <button type="button" aria-label={t.remove + " " + chip.label}
              onClick={() => { chip.remove(); trigger.current?.focus(); }}>{chip.label}<AdminIcon name="close" size={16}/></button>
          </Appear>)}
          <button type="button" className={styles.clearChip} onClick={() => { list.clear(); input.current?.focus(); }}>{t.clear}</button>
        </div>
      </Appear>
    </div></div>
  </div>;
}

type LegacyPagerProps = { list: AdminList; result: {page: number; pages: number; total: number} };

export function Pager(props: PagedResultsProps | LegacyPagerProps) {
  return "data" in props ? <PagedResults {...props}/> : <LegacyPager {...props}/>;
}

function LegacyPager({ list, result }: LegacyPagerProps) {
  const t = useToolbarCopy().adminToolbar;
  const {page, pages} = result;
  if (list.paging) return <NumberedPager list={list} total={result.total} page={page}/>;
  if (pages <= 1) return null;
  function go(next: number) {
    list.change({page: next === 1 ? "" : String(next)});
    document.querySelector<HTMLElement>("[data-admin-toolbar] button[aria-haspopup]")?.focus({preventScroll:true});
    document.querySelector("[data-admin-toolbar]")?.scrollIntoView({block:"start",behavior:"instant"});
  }
  return <nav className={styles.pager} aria-label={t.page}>
    <button type="button" disabled={page === 1} onClick={() => go(page-1)}>{t.prev}</button>
    <span aria-live="polite">{page} / {pages}</span>
    <button type="button" disabled={page === pages} onClick={() => go(page+1)}>{t.next}</button>
  </nav>;
}

/** Also used by the Products header with its status tabs. */
export function ListPreferences({ list }: { list: AdminList }) {
  const t = useToolbarCopy().adminToolbar;
  const id = useId();
  if (!list.paging) return null;
  return <div className={styles.preferences}>
      <label htmlFor={id}>{t.per}
        <GlideSelect id={id} ariaLabel={t.per} size="lg" align="right" menuWidth={110}
          className={styles.per} value={String(list.per)} onChange={per => list.change({ per })}
          options={pageSizes.map(size => ({ value: String(size), label: String(size) }))}/>
      </label>
      {list.paging.board && <Segment label={t.view} size="sm" value={list.view}
        items={[{value:"list",label:t.list},{value:"board",label:t.board}]}
        onChange={view => list.change({view})}/>}
    </div>;
}
