"use client";

// Adapted from React Bits Branched Menu (MIT + Commons Clause).
// See THIRD_PARTY_NOTICES.md. Uses real Next links and the shared admin icons.
import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { ADMIN_DURATION_MS, ADMIN_EASE } from "./motion/tokens";
import { Collapse } from "./motion/Collapse";
import Link from "@/components/ui/LoadingLink";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { AdminIcon, type AdminIconName } from "./kit/AdminIcon";

export interface BranchLink { href: string; label: string; icon: AdminIconName; count?: number; accessibleLabel?: string }
export interface BranchSection { id: string; label: string; items: BranchLink[] }
export function adminPathActive(path: string, href: string) {
  return href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`);
}

export function BranchedMenu({ sections, pathname, onNavigate, compact = false, rail = false }: {
  sections: BranchSection[]; compact?: boolean; rail?: boolean; pathname: string; onNavigate?: () => void;
}) {
  // The Sheet retains the original tree geometry.
  const [ROW, GAP, PAD, TRUNK, RADIUS, INDENT] = compact ? [44, 1, 2, 8, 7, 26] : [44, 8, 6, 12, 9, 34];
  const rowY = (index: number) => PAD + index * (ROW + GAP) + ROW / 2;
  const branch = (index: number) => `M ${TRUNK} ${rowY(index) - RADIUS} A ${RADIUS} ${RADIUS} 0 0 0 ${TRUNK + RADIUS} ${rowY(index)} H ${INDENT - 5}`;
  const reach = (index: number) => `M ${TRUNK} 0 V ${rowY(index) - RADIUS} A ${RADIUS} ${RADIUS} 0 0 0 ${TRUNK + RADIUS} ${rowY(index)} H ${INDENT - 5}`;

  const [folded, setFolded] = useState<string[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const id = useId();
  const nav = useRef<HTMLDivElement>(null);
  const heads = useRef<(HTMLButtonElement | null)[]>([]);
  const marker = useRef<HTMLSpanElement>(null);
  const activeSection = sections.findIndex(section => section.items.some(item => adminPathActive(pathname, item.href)));
  const markerShown = activeSection >= 0 && !folded.includes(sections[activeSection].id);

  useLayoutEffect(() => {
    let glide: Animation | undefined;
    const place = () => {
      const head = heads.current[activeSection];
      const bar = marker.current;
      if (!bar || !head) return;
      const next = head.offsetTop + (head.offsetHeight - 16) / 2;
      const last = parseFloat(bar.style.top);
      if (next === last) return;
      bar.style.top = next + "px";
      if (!Number.isFinite(last) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      glide?.cancel();
      glide = bar.animate([{ transform:"translateY(" + (last - next) + "px)" }, { transform:"none" }], {
        duration: ADMIN_DURATION_MS.slow, easing: "cubic-bezier(" + ADMIN_EASE.inOut.join(",") + ")",
      });
    };
    place();
    const stop = afterFontsReady(place);
    const observer = new ResizeObserver(place);
    if (nav.current) observer.observe(nav.current);
    return () => { stop(); observer.disconnect(); glide?.cancel(); };
  }, [activeSection, markerShown]);

  return <div ref={nav} className="admin-branch-menu">
    <span ref={marker} className="admin-branch-marker" data-on={markerShown || undefined} aria-hidden="true" />
    {sections.map((section, index) => {
      const open = !folded.includes(section.id);
      const bodyId = `${id}-${index}`;
      const height = PAD * 2 + section.items.length * ROW + Math.max(0, section.items.length - 1) * GAP;
      return <div className="admin-branch-section" key={section.id} data-open={open || undefined}>
        <button ref={element => { heads.current[index] = element; }} type="button" className="admin-branch-head"
          aria-expanded={open} aria-controls={bodyId} data-sidebar-tip={rail ? section.label : undefined}
          onClick={() => setFolded(current => open ? [...current, section.id] : current.filter(key => key !== section.id))}>
          <span>{section.label}</span><AdminIcon name="chevronDown" size={16} />
        </button>
        <div id={bodyId}>
          <Collapse open={open}>
            <div className="admin-branch-tree" style={{ height, gap: GAP, paddingBlock: PAD }} onMouseLeave={() => setHovered(null)}>
              <svg className="admin-branch-lines" width={INDENT} height={height} aria-hidden="true">
                <path className="admin-branch-base" d={`M ${TRUNK} 0 V ${rowY(section.items.length - 1) - RADIUS}`} />
                {section.items.map((item, k) => {
                  const selected = hovered ? hovered === item.href : adminPathActive(pathname, item.href);
                  return <g key={item.href}>
                    <path className="admin-branch-base" d={branch(k)} />
                    <path className="admin-branch-reach" d={reach(k)} pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: selected ? 0 : 1 }} />
                  </g>;
                })}
              </svg>
              {section.items.map(item => <Link key={item.href} href={item.href} aria-label={item.accessibleLabel} style={{ height: ROW, marginLeft: rail ? 0 : INDENT }} className="admin-branch-item"
                data-sidebar-tip={rail ? item.label : undefined}
                aria-current={adminPathActive(pathname, item.href) ? "page" : undefined} tabIndex={open ? 0 : -1}
                onMouseEnter={() => setHovered(item.href)} onFocus={() => setHovered(item.href)} onBlur={() => setHovered(null)} onClick={onNavigate}>
                <AdminIcon name={item.icon} /><span>{item.label}</span>
                {!!item.count && <b className="admin-nav-count">{item.count}</b>}
              </Link>)}
            </div>
          </Collapse>
        </div>
      </div>;
    })}
  </div>;
}
