"use client";

import { Component, createRef, type CSSProperties, type ReactNode } from "react";
import { easing, fade, reducedMotion } from "./motion";
import type { Rows } from "./preferences";
import styles from "./paging.module.css";

type Props = {
  page: number;
  perPage: number;
  rows: Rows;
  filterKey: string;
  children: ReactNode;
};

type Snapshot =
  | { kind: "fade" }
  | { kind: "slide"; direction: number; old: HTMLElement }
  | { kind: "reflow"; rects: Map<string, DOMRect> }
  | null;

// React runs getSnapshotBeforeUpdate before changing the DOM, even if the
// server took seconds to respond. Keep the live cards mounted for density.
export class ResultsTransition extends Component<Props, object, Snapshot> {
  private grid = createRef<HTMLDivElement>();
  private overlay = createRef<HTMLDivElement>();
  private animations: Animation[] = [];

  getSnapshotBeforeUpdate(prev: Props): Snapshot {
    const { page, perPage, rows, filterKey } = this.props;
    const grid = this.grid.current!;
    if (prev.page === page && prev.perPage === perPage && prev.filterKey === filterKey &&
        prev.rows === rows) return null;
    if (reducedMotion() || filterKey !== prev.filterKey) return { kind: "fade" };
    if (prev.perPage === perPage && prev.page !== page) {
      const old = grid.cloneNode(true) as HTMLElement;
      old.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      return { kind: "slide", direction: Math.sign(page - prev.page), old };
    }
    const rects = new Map<string, DOMRect>();
    for (const card of grid.querySelectorAll<HTMLElement>(":scope > [data-family]")) {
      rects.set(card.dataset.family!, card.getBoundingClientRect());
    }
    return { kind: "reflow", rects };
  }

  componentWillUnmount() {
    this.cancel();
  }

  private cancel() {
    this.animations.forEach(animation => animation.cancel());
    this.animations = [];
    this.overlay.current?.replaceChildren();
  }

  componentDidUpdate(_: Props, _state: object, snapshot?: Snapshot) {
    if (!snapshot) return;
    this.cancel();
    const grid = this.grid.current!;
    const cards = Array.from(grid.children) as HTMLElement[];
    if (snapshot.kind === "fade") {
      this.animations.push(fade(grid));
      return;
    }
    if (snapshot.kind === "slide") {
      const { old, direction } = snapshot;
      this.overlay.current!.append(old);
      // Keep section titles legible while the two layers overlap.
      for (const heading of old.querySelectorAll(":scope > :not([data-family])")) {
        this.animations.push(heading.animate([{ opacity: 1 }, { opacity: 0 }],
          { duration: 90, fill: "forwards" }));
      }
      const out = old.animate([
        { transform: "none", opacity: 1 }, { transform: "translateX(" + -direction * 48 + "px)", opacity: 0 },
      ], { duration: 300, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      out.onfinish = () => old.remove();
      this.animations.push(out);
      cards.forEach((card, index) => this.animations.push(card.animate([
        { transform: "translateX(" + direction * 56 + "px)", opacity: 0 }, { transform: "none", opacity: 1 },
      ], { duration: 520, delay: card.hasAttribute("data-family") ? 60 + Math.min(index, 8) * 30 : 90, easing, fill: "backwards" })));
      return;
    }

    const after = cards.map(card => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      const b = snapshot.rects.get(card.dataset.family ?? "");
      const a = after[i];
      if (!b || !a.width || !a.height) {
        this.animations.push(fade(card));
        return;
      }
      if ((a.top > innerHeight && b.top > innerHeight) || (a.bottom < 0 && b.bottom < 0)) return;
      const move = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width}, ${b.height / a.height})`;
      this.animations.push(card.animate([
        { transform: move, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" },
      ], { duration: 480, easing }));
    });
  }

  render() {
    const { rows, children } = this.props;
    const style = { "--phone": rows.phone, "--tablet": rows.tablet, "--laptop": rows.laptop } as CSSProperties;
    return <div className={styles.stage}>
      <div ref={this.overlay} className={styles.overlay} inert aria-hidden="true" />
      <div ref={this.grid} className={styles.grid} data-shop-grid="" data-phone={rows.phone} style={style}>{children}</div>
    </div>;
  }
}
