"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { SwipeToast } from "../kit/SwipeToast";
import { enqueue, feedbackCopy, toastLimit, type Toast } from "./feedback";
import { FeedbackContext } from "./copy";
import "./feedback-motion.css";

type Notify = (item: Omit<Toast, "id">) => () => void;
const Notifications = createContext<Notify>(() => () => {});

export function useAdminToast() {
  return { toast: useContext(Notifications), copy: useContext(FeedbackContext) };
}

export function AdminToastProvider({ children, locale = "en" }: {
  children: ReactNode; locale?: keyof typeof feedbackCopy;
}) {
  const [queue, setQueue] = useState<Toast[]>([]);
  const next = useRef(0);
  const toast = useCallback<Notify>(input => {
    const item = { ...input, id: ++next.current };
    setQueue(items => enqueue(items, item));
    return () => setQueue(items => items.filter(entry => entry.id !== item.id));
  }, []);
  const dismiss = useCallback((id: number) => setQueue(items => items.filter(t => t.id !== id)), []);
  return <FeedbackContext.Provider value={feedbackCopy[locale]}>
    <Notifications.Provider value={toast}>
      {children}
      <div className="admin-toasts" role="status" aria-live="polite" aria-relevant="additions" aria-atomic="false">
        <AnimatePresence mode="popLayout">
          {queue.slice(0, toastLimit).map(item =>
            <SwipeToast key={item.id} item={item} copy={feedbackCopy[locale]} dismiss={dismiss}/>)}
        </AnimatePresence>
      </div>
    </Notifications.Provider>
  </FeedbackContext.Provider>;
}
