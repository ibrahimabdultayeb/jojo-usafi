"use client";

// Adapted from React Bits Glide Select by David Haz. See THIRD_PARTY_NOTICES.md.
// Keeps the corner pop and gliding highlight; adds form validation, scrollable
// options and a viewport-positioned portal so menus cannot be clipped by cards.
import { lockPageScroll } from "@/lib/a11y/scroll-lock";
import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { WidthReserver } from "./StableText";
import { Icon } from "./Icon";
import { InlineLoader } from "./Loader";
import "./GlideSelect.css";

export interface GlideSelectOption { value: string; label: ReactNode; textValue?: string; disabled?: boolean; tag?: string }
interface Props {
  animateOptions?: boolean;
  size?: "sm" | "md" | "lg" | "checkout" | "shop";
  radius?: number;
  menuWidth?: number;
  menuBounds?: () => { bars: NodeListOf<HTMLElement>; top: number; bottom: number };
  placement?: "top" | "bottom";
  align?: "left" | "right";
  rememberPosition?: boolean;
  showTags?: boolean;
  options: GlideSelectOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  busy?: boolean;
  placeholder?: string;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}
const textOf = (option: GlideSelectOption) => option.textValue ?? (typeof option.label === "string" ? option.label : option.value);

const sizes = {
  sm: { chip: 32, row: 28, font: 12 },
  md: { chip: 38, row: 34, font: 13 },
  lg: { chip: 44, row: 40, font: 14 },
  shop: { chip: 44, row: 44, font: 14 },
  checkout: { chip: 56, row: 48, font: 16 },
};
const pop = 180;
const popOut = Math.round(pop * 2 / 3);

export default function GlideSelect({
  animateOptions, options, value, onChange, ariaLabel, id, name, required, disabled, busy,
  placeholder = "Select…", className = "", "aria-describedby": describedBy, "aria-invalid": fieldInvalid,
  size = "md", radius = 12, menuWidth = 176, menuBounds, placement = "bottom", align = "left",
  rememberPosition = true, showTags = true,
}: Props) {
  const { chip, row, font } = sizes[size];
  const dimensions = {
    "--gs-chip": `${chip}px`, "--gs-row": `${row}px`, "--gs-font": `${font}px`,
    "--gs-radius": `${radius}px`, "--gs-inner": `${Math.max(0, radius - 4)}px`,
    "--gs-pop": `${pop}ms`, "--gs-out": `${popOut}ms`,
  } as CSSProperties;
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listId = `${triggerId}-options`;
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreAfterBusy = useRef(false);
  const restoreAfterEscape = useRef<Element | null>(null);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const menu = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const typed = useRef({ text: "", at: 0 });
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const [active, setActive] = useState(-1);
  const [invalid, setInvalid] = useState(false);
  const drag = useRef<number | null>(null);
  const revealActive = useRef(false);
  // Server-backed choices such as page size may arrive after the close.
  // Animate the new label once it renders, never the previous value.
  const [swapValue, setSwapValue] = useState<string>();
  const selected = options.findIndex(option => option.value === value);
  const blocked = disabled || busy;
  const optionsKey = options.map(option => `${option.value}:${!!option.disabled}`).join("|");

  const close = useCallback((immediate = false) => {
    if (phase === "closed") return;
    drag.current = null;
    typed.current = { text: "", at: 0 };
    clearTimeout(closeTimer.current);
    // Both the system and storefront motion preferences disable the pop.
    // Release the page lock immediately when there is no exit to play.
    const instant = immediate || (size === "shop" && menu.current && getComputedStyle(menu.current).animationName === "none");
    setPhase(instant ? "closed" : "closing");
    if (!instant) closeTimer.current = setTimeout(() => setPhase("closed"), popOut + 20);
  }, [phase, size]);
  function open(last = false) {
    if (blocked || !options.length) return;
    // A native modal makes everything outside it inert, including a body portal.
    setPortal(trigger.current?.closest<HTMLDialogElement>("dialog[open]") ?? document.body);
    clearTimeout(closeTimer.current);
    const enabled = options.map((option, index) => option.disabled ? -1 : index).filter(index => index >= 0);
    revealActive.current = true;
    setActive(selected >= 0 && !options[selected].disabled ? selected : (last ? enabled.at(-1) : enabled[0]) ?? -1);
    setPhase("open");
  }
  function pick(index: number) {
    const option = options[index];
    if (!option || option.disabled || blocked) return;
    setInvalid(false);
    close();
    trigger.current?.focus({ preventScroll: true });
    if (option.value !== value) { restoreAfterBusy.current = true; setSwapValue(option.value); onChange(option.value); }
  }

  // Shop paging opens directly over the page. Keep the list scrollable
  // and the grid still for the entire pop, including the closing frames.
  const present = phase !== "closed";
  useLayoutEffect(() => {
    if (size === "shop" && present && menu.current) return lockPageScroll(menu.current);
  }, [present, size]);

  useLayoutEffect(() => {
    if (phase === "closed") return;
    const button = trigger.current;
    const popup = menu.current;
    const viewport = list.current;
    if (!button || !popup || !viewport) return;
    // Checkout rows slide in from 14px below. Their temporary scroll overflow
    // must not resize the observed viewport while WebKit toggles its scrollbar.
    const rows = size === "checkout" && animateOptions
      ? viewport.querySelector<HTMLElement>(".animated-list") : null;
    const place = () => {
      // The chip scales on press. Anchor to its stationary box.
      const rect = (root.current ?? button).getBoundingClientRect();
      const screen = window.visualViewport;
      const top = screen?.offsetTop ?? 0;
      const left = screen?.offsetLeft ?? 0;
      const available = Math.min(document.documentElement.clientWidth, screen?.width ?? Infinity);
      let bottom = top + (screen?.height ?? window.innerHeight);
      let ceiling = top;
      if (size === "checkout") {
        const bar = document.querySelector("[data-checkout-bar]")?.getBoundingClientRect();
        const header = document.querySelector("header")?.getBoundingClientRect();
        if (bar?.height) bottom = Math.min(bottom, bar.top);
        if (header?.height) ceiling = Math.max(top, header.bottom);
      }
      if (menuBounds) {
        const bounds = menuBounds();
        ceiling = Math.max(ceiling, bounds.top);
        bottom = Math.min(bottom, bounds.bottom);
      }
      const below = bottom - rect.bottom - 14;
      const above = rect.top - ceiling - 14;
      const width = Math.min(Math.max(rect.width, menuWidth), available - 24);
      popup.style.width = width + "px";
      // Measure the actual list. Long translated options can wrap onto two lines.
      const desired = Math.min(320, (rows?.offsetHeight ?? viewport.scrollHeight) + 8);
      const onTop = placement === "top" ? above >= desired || above > below : below < desired && above > below;
      // A short landscape viewport may have less than one row on either
      // side. Allow the menu to cover the chip before losing the last row.
      const minimum = menuBounds ? Math.min(row + 8, bottom - ceiling - 16) : 0;
      const height = Math.min(desired, Math.max(0, minimum, onTop ? above : below));
      const x = align === "right" ? rect.right - width : rect.left;
      popup.dataset.side = onTop ? "top" : "bottom";
      popup.style.transformOrigin = (onTop ? "bottom " : "top ") + align;
      popup.style.left = Math.max(left + 12, Math.min(x, left + available - width - 12)) + "px";
      const y = onTop ? rect.top - height - 6 : rect.bottom + 6;
      popup.style.top = (menuBounds ? Math.max(ceiling + 8, Math.min(y, bottom - height - 8)) : y) + "px";
      popup.style.maxHeight = height + "px";
    };
    const styles = getComputedStyle(button);
    for (const name of ["surface", "highlight", "text", "muted", "accent", "border"]) {
      const key = "--gs-" + name;
      popup.style.setProperty(key, styles.getPropertyValue(key));
    }
    place();
    const scroll = (e: Event) => { if (e.target !== viewport) place(); };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", scroll, true);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    const observer = new ResizeObserver(place);
    observer.observe(button);
    menuBounds?.().bars.forEach(bar => observer.observe(bar));
    observer.observe(viewport);
    const stop = afterFontsReady(place);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", scroll, true);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
      stop();
      observer.disconnect();
    };
  }, [phase, optionsKey, size, animateOptions, placement, align, menuWidth, menuBounds, row]);

  useLayoutEffect(() => {
    if (phase !== "open") return;
    const viewport = list.current;
    const option = viewport?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    const pill = viewport?.querySelector<HTMLElement>(".glide-select__pill");
    if (!viewport || !pill) return;
    if (!option) { pill.style.opacity = "0"; return; }
    let previousHeight = viewport.clientHeight;
    const align = () => {
      pill.style.transitionDuration = pill.style.opacity === "1" ? "" : "0ms, 150ms";
      pill.style.transform = `translateY(${option.offsetTop}px)`;
      pill.style.height = `${option.offsetHeight}px`;
      pill.style.opacity = "1";
      // A wrapping filter bar can shrink an open list. Keep keyboard focus
      // in view without fighting ordinary touch scrolling or hover.
      const shrank = viewport.clientHeight < previousHeight;
      previousHeight = viewport.clientHeight;
      if (!revealActive.current && !(menuBounds && shrank)) return;
      revealActive.current = false;
      if (option.offsetTop < viewport.scrollTop) viewport.scrollTop = option.offsetTop;
      else if (option.offsetTop + option.offsetHeight > viewport.scrollTop + viewport.clientHeight) viewport.scrollTop = option.offsetTop + option.offsetHeight - viewport.clientHeight;
    };
    align();
    const stop = afterFontsReady(align);
    const observer = new ResizeObserver(align);
    observer.observe(viewport);
    return () => { stop(); observer.disconnect(); };
  }, [active, phase, optionsKey, menuBounds]);

  // Safari can leave focus on the page after a click. Capture only while
  // open, before a parent sheet or native dialog can consume the same Escape.
  useLayoutEffect(() => {
    if (phase !== "open") return;
    restoreAfterEscape.current = null;
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      trigger.current?.focus({ preventScroll: true });
      if (document.activeElement !== trigger.current) restoreAfterEscape.current = document.activeElement;
      close();
    }
    document.addEventListener("keydown", escape, true);
    return () => document.removeEventListener("keydown", escape, true);
  }, [phase, close]);

  useEffect(() => {
    if (phase === "closed") return;
    function outside(event: PointerEvent) {
      const target = event.target as Node;
      if (!root.current?.contains(target) && !menu.current?.contains(target)) close();
    }
    function blur(event: FocusEvent) {
      if (!root.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", blur);
    return () => { document.removeEventListener("pointerdown", outside, true); document.removeEventListener("focusin", blur); };
  }, [phase, close]);
  useLayoutEffect(() => {
    // Scroll unlock runs after the closing commit. At a scrollbar breakpoint
    // the trigger can stay hidden until the next frame. Don't override Tab.
    const previous = restoreAfterEscape.current;
    if (phase !== "closed" || !previous) return;
    restoreAfterEscape.current = null;
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === previous) trigger.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);
  useLayoutEffect(() => {
    if (blocked || !restoreAfterBusy.current) return;
    restoreAfterBusy.current = false;
    // Native disabled controls blur while a quote/navigation is pending.
    // Restore only our selection's focus, never steal it from another control.
    if (document.activeElement === document.body || document.activeElement === trigger.current) {
      trigger.current?.focus({ preventScroll: true });
    }
  }, [blocked, value, phase]);
  useEffect(() => { if (blocked) close(true); }, [blocked, close]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key;
    if (blocked) return;
    if (key === "Escape" && phase === "closing") { close(true); return; }
    if (key === "Tab") { close(); return; }
    if (phase !== "open" && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(key)) {
      event.preventDefault(); open(key === "ArrowUp"); return;
    }
    if (phase === "open" && (key === "Enter" || key === " ")) { event.preventDefault(); pick(active < 0 ? selected : active); return; }
    const enabled = options.map((option, index) => option.disabled ? -1 : index).filter(index => index >= 0);
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      if (!enabled.length) return;
      revealActive.current = true;
      const i = enabled.indexOf(active);
      setActive(key === "Home" ? enabled[0] : key === "End" ? enabled.at(-1)! : enabled[Math.min(enabled.length - 1, Math.max(0, i + (key === "ArrowDown" ? 1 : -1)))]);
    } else if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      const now = Date.now();
      typed.current.text = now - typed.current.at < 600 ? typed.current.text + key.toLowerCase() : key.toLowerCase();
      typed.current.at = now;
      const match = enabled.find(index => textOf(options[index]).toLowerCase().startsWith(typed.current.text));
      if (match !== undefined) { if (phase !== "open") open(); revealActive.current = true; setActive(match); }
    }
  }

  // Capture a mouse drag, but leave touch scrolling and the scrollbar native.
  // Cancel mousedown (including the one synthesized after a tap) so even a
  // disabled option keeps keyboard focus on the combobox.
  function rowAt(x: number, y: number) {
    const option = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-index]");
    if (!option || !list.current?.contains(option)) return -1;
    const index = Number(option.dataset.index);
    return options[index]?.disabled ? -1 : index;
  }

  const rows = phase !== "closed" && options.map((option, index) => <div key={option.value} id={`${listId}-${index}`} role="option" aria-selected={value === option.value} aria-disabled={option.disabled || undefined}
    data-index={index} className="glide-select__option" onPointerMove={event => { if (event.pointerType !== "touch" && !option.disabled) setActive(index); }} onClick={() => { if (phase === "open") pick(index); }}>
    <span className="glide-select__name">{option.label}</span>{showTags && option.tag && <span className="glide-select__tag">{option.tag}</span>}
    <Icon name="check" className={`glide-select__check ${value === option.value ? "" : "invisible"}`}/>
  </div>);

  return <span ref={root} className={`glide-select ${className}`} style={dimensions} data-size={size} data-disabled={blocked || undefined}>
    <button ref={trigger} id={triggerId} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={phase === "open"}
      aria-controls={phase !== "closed" ? listId : undefined} aria-activedescendant={phase === "open" && active >= 0 ? `${listId}-${active}` : undefined}
      aria-label={ariaLabel} aria-describedby={describedBy} aria-required={required || undefined} aria-invalid={fieldInvalid || invalid || undefined} aria-busy={busy || undefined}
      disabled={blocked} className="glide-select__trigger" onClick={() => phase === "open" ? close() : open()} onKeyDown={onKeyDown}>
      <span className="glide-select__width">
        <WidthReserver variants={options.map(textOf)}/>
        <span className="glide-select__label" key={value} data-swap={swapValue === value || undefined}
          data-empty={selected < 0 || (required && !value) || undefined}
          onAnimationEnd={() => setSwapValue(undefined)}>
          {selected >= 0 ? options[selected].label : placeholder}
        </span>
      </span>
      {busy ? <InlineLoader /> : <Icon name="chevronDown" className="glide-select__chevron"/>}
    </button>
    {(name || required) && <select className="glide-select__native" name={name} value={value} required={required} disabled={blocked} tabIndex={-1} aria-hidden="true"
      onChange={event => { setInvalid(false); onChange(event.target.value); }} onInvalid={event => { event.preventDefault(); setInvalid(true); trigger.current?.focus(); open(); }}>
      {!options.some(option => option.value === "") && <option value=""/>}
      {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{textOf(option)}</option>)}
    </select>}
    {phase !== "closed" && portal && createPortal(
      <div ref={menu} className="glide-select__menu" data-size={size} data-state={phase} data-align={align} style={dimensions}
        aria-hidden={phase === "closing" || undefined}
        onMouseDown={event => event.preventDefault()}>
        <div ref={list} id={listId} role="listbox" aria-label={ariaLabel} className="glide-select__list"
          data-live={active >= 0 || undefined}
          onPointerLeave={() => { if (!rememberPosition && drag.current === null) setActive(-1); }}
          onPointerDown={event => {
            if (event.pointerType !== "mouse" || event.button !== 0 || !event.isPrimary) return;
            const index = rowAt(event.clientX, event.clientY);
            if (index < 0) return;
            drag.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            setActive(index);
          }}
          onPointerMove={event => {
            if (event.pointerId === drag.current) setActive(rowAt(event.clientX, event.clientY));
          }}
          onPointerUp={event => {
            if (event.pointerId !== drag.current) return;
            drag.current = null;
            pick(rowAt(event.clientX, event.clientY));
          }}
          onLostPointerCapture={() => { drag.current = null; }}>
          <span className="glide-select__pill" data-rest={active === selected || undefined} aria-hidden="true"/>
          {animateOptions ? <AnimatedList fade="parent">{rows}</AnimatedList> : rows}
        </div>
      </div>, portal)}
  </span>;
}
