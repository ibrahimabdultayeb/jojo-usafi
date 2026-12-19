"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Footer link groups. On laptops and tablets (640 px and up) they render exactly
 * as plain columns (the phone header is display:none there). Below 640 px each
 * group becomes an accordion header (44 px+) and only one group is open at a time.
 */
export function FooterGroups({ groups }: { groups: { id: string; title: string; content: ReactNode }[] }) {
  const base = useId();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      {groups.map(({ id, title, content }) => {
        const isOpen = open === id;
        const panelId = `${base}-${id}`;
        return (
          <div className="showroom-footer-group" data-open={isOpen || undefined} key={id}>
            <h2 className="showroom-footer-title">{title}</h2>
            <h2 className="showroom-footer-title-phone">
              <button type="button" aria-expanded={isOpen} aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : id)}>
                <span>{title}</span>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                  <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </h2>
            <div className="showroom-footer-panel" id={panelId}>
              <div>{content}</div>
            </div>
          </div>
        );
      })}
    </>
  );
}
