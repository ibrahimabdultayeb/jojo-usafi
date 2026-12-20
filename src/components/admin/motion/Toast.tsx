"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "@/components/ui/Icon";
import { enqueue, feedbackCopy, toastLimit, type Toast } from "./feedback";
import { FeedbackContext } from "./copy";
import { useLocale } from "@/lib/i18n/client";
import { ADMIN_DURATION_MS, ADMIN_EASE, ADMIN_SHIFT_PX, seconds } from "./tokens";
import "./feedback-motion.css";

type Notify = (item: Omit<Toast, "id">) => () => void;
const Notifications = createContext<Notify>(() => () => {});
const lifetime = 4000;

export function useAdminToast() {
  return { toast: useContext(Notifications), copy: useContext(FeedbackContext) };
}

export function AdminToastProvider({ children, locale = "en" }: {
  children: ReactNode; locale?: keyof typeof feedbackCopy;
}) {
  // ADMIN-I18N: the remembered admin language (AdminLocaleProvider) counts too, so toasts
  // stay in Kiswahili on pages reached without `?lang=sw`.
  const admin = useLocale().locale;
  const active = locale === "sw" ? "sw" : admin;
  const [queue, setQueue] = useState<Toast[]>([]);
  const next = useRef(0);
  const toast = useCallback<Notify>(input => {
    const item = { ...input, id: ++next.current };
    setQueue(items => enqueue(items, item));
    return () => setQueue(items => items.filter(entry => entry.id !== item.id));
  }, []);
  const dismiss = useCallback((id: number) => setQueue(items => items.filter(t => t.id !== id)), []);
  return <FeedbackContext.Provider value={feedbackCopy[active]}>
    <Notifications.Provider value={toast}>
      {children}
      <div className="admin-toasts" role="status" aria-live="polite" aria-relevant="additions">
        <AnimatePresence mode="popLayout">
          {queue.slice(0, toastLimit).map(item =>
            <Message key={item.id} item={item} dismiss={dismiss}/>)}
        </AnimatePresence>
      </div>
    </Notifications.Provider>
  </FeedbackContext.Provider>;
}

function Message({ item, dismiss, ref }: {
  item: Toast; dismiss: (id: number) => void; ref?: React.Ref<HTMLDivElement>;
}) {
  const copy = useContext(FeedbackContext);
  const reduced = useReducedMotion();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const remaining = useRef(lifetime);
  const paused = hover || focus;
  useEffect(() => {
    if (item.error || paused) return;
    const start = performance.now();
    const timer = setTimeout(() => dismiss(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= performance.now() - start;
    };
  }, [paused, dismiss, item]);
  return <motion.div ref={ref} layout={reduced ? false : "position"} className="admin-toast"
    initial={{ opacity: 0, y: reduced ? 0 : ADMIN_SHIFT_PX }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: seconds(ADMIN_DURATION_MS.base), ease: ADMIN_EASE.out }}
    exit={{ opacity: 0, y: reduced ? 0 : ADMIN_SHIFT_PX / 2, transition: { duration: seconds(ADMIN_DURATION_MS.exit), ease: ADMIN_EASE.in } }}
    onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    onFocus={() => setFocus(true)} onBlur={e => setFocus(e.currentTarget.contains(e.relatedTarget))}>
    <Icon name={item.error ? "close" : "check"} className="size-5 shrink-0"/>
    <span>{item.message}</span>
    {item.undo && <button type="button" onClick={() => { dismiss(item.id); item.undo?.(); }}>{copy.undo}</button>}
    {item.retry && <button type="button" onClick={() => { dismiss(item.id); item.retry?.(); }}>{copy.retry}</button>}
    <button type="button" aria-label={copy.dismiss} onClick={() => dismiss(item.id)}>
      <Icon name="close" className="size-4"/>
    </button>
  </motion.div>;
}
