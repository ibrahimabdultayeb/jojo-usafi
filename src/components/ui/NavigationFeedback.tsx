"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

/** Next owns each link's lifecycle. The workspace presents one shared pending state. */
const NavigationFeedbackContext = createContext<{
  pending: boolean;
  setLinkPending: (id: string, pending: boolean) => void;
} | null>(null);

export function NavigationFeedbackProvider({ children }: { children: ReactNode }) {
  const [links, setLinks] = useState<Set<string>>(() => new Set());
  const setLinkPending = useCallback((id: string, pending: boolean) => {
    setLinks(current => {
      if (current.has(id) === pending) return current;
      const next = new Set(current);
      if (pending) next.add(id); else next.delete(id);
      return next;
    });
  }, []);
  const value = useMemo(() => ({ pending: links.size > 0, setLinkPending }), [links.size, setLinkPending]);
  return <NavigationFeedbackContext.Provider value={value}>{children}</NavigationFeedbackContext.Provider>;
}

export function useNavigationFeedback() { return useContext(NavigationFeedbackContext); }
