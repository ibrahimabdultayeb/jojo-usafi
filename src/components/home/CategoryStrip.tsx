"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";

export function CategoryStrip({ label, more, start, children }: {
  label: string; more: string; start: string; children: ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<"fits" | "more" | "end">("fits");
  const { reduced, systemReduced } = useShowroomMotion();

  useEffect(() => {
    const strip = row.current!;
    const measure = () => {
      const remaining = strip.scrollWidth - strip.clientWidth;
      setEdge(remaining <= 1 ? "fits" : remaining - strip.scrollLeft <= 1 ? "end" : "more");
    };
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    for (const link of strip.children) observer.observe(link);
    strip.addEventListener("scroll", measure, { passive: true });
    return () => {
      strip.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [children]);

  function advance() {
    const strip = row.current!;
    strip.scrollTo({
      left: edge === "end" ? 0 : strip.scrollLeft + strip.clientWidth * 0.75,
      behavior: reduced || systemReduced ? "instant" : "smooth",
    });
  }

  return (
    <nav className="showroom-category-strip" aria-label={label}>
      <div className="showroom-chips" ref={row}>{children}</div>
      {edge !== "fits" && (
        <button type="button" aria-label={edge === "end" ? start : more} onClick={advance}>
          <Icon name={edge === "end" ? "arrowLeft" : "arrowRight"} />
        </button>
      )}
    </nav>
  );
}
