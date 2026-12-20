"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { showroomCopy } from "@/components/home/showroom-copy";
import { useLocale } from "@/lib/i18n/client";
import { useShowroomMotion } from "./ShowroomMotion";

/**
 * Thin bar above the header. On phones there is only room for one message at a
 * time, so it rotates; from `sm` up all three sit on one line.
 *
 * Floating layer: `z-10` — in flow, and it scrolls away under the sticky header.
 *
 * `override` is what the Owner typed on the Website screen. One sentence
 * replaces all three and stops the rotation, because a single message that
 * moves is harder to read than one that does not. Blank means the built-in
 * wording, never silence — the strip is hidden by its own switch instead.
 */
export function AnnouncementBar({ override }: { override?: string | null }) {
  const { t, locale } = useLocale();
  const { reduced } = useShowroomMotion();
  const announcements = override ? [override] : t.announcements;
  const [dismissed, setDismissed] = useState(false);
  const storageKey = "jojo-usafi.announcement.v1";
  useEffect(() => {
    try { setDismissed(sessionStorage.getItem(storageKey) === "1"); } catch { /* Storage blocked */ }
  }, []);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (announcements.length < 2 || reduced) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % announcements.length);
    }, 4000);
    return () => window.clearInterval(id);
  }, [announcements.length, reduced]);

  return (
    <div role="region" aria-label={`${t.footer.company} · ${showroomCopy(locale).information}`} data-dismissed={dismissed || undefined} className="showroom-utility relative z-10">
      <div className="showroom-wrap flex h-[38px] items-center justify-center overflow-hidden">
        {/* Modulo, not the raw index: an Owner saving an override takes the
            list from three messages to one while the timer may be on 2. */}
        <p key={index} className="fade-in text-center text-[11px] font-bold tracking-wide sm:hidden">
          {announcements[index % announcements.length]}
        </p>
        <div className="hidden items-center gap-3 text-[11px] font-bold tracking-wide sm:flex md:gap-5 md:text-xs">
          {announcements.map((message, i) => (
            <span key={message} className="flex items-center gap-3 md:gap-5">
              {i > 0 && <span aria-hidden className="h-3 w-px bg-white/25" />}
              <span>{message}</span>
            </span>
          ))}
        </div>
      </div>
      <button type="button" aria-label={t.mobileNav.dismiss}
        className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center lg:hidden"
        onClick={() => {
          setDismissed(true);
          try { sessionStorage.setItem(storageKey, "1"); } catch { /* Storage blocked */ }
        }}>
        <Icon name="close" className="size-4" />
      </button>
    </div>
  );
}
