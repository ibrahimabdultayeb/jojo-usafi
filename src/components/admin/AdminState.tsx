"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { useLocale } from "@/lib/i18n/client";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";
import { SectionLoader } from "@/components/ui/Loader";

import { ADMIN_DURATION_MS } from "./motion/tokens";
import { RouteFallback } from "./motion/Reveal";

export function AdminRouteSkeleton({ shape, children }: {
  shape: "list" | "detail" | "editor" | "cards" | "report" | "orders";
  children?: ReactNode;
}) {
  return <RouteFallback>
    <div className="admin-route-shapes" data-shape={shape} aria-hidden="true">
      <span className="admin-shape-heading"/>
      <span className="admin-shape-toolbar"/>
      <div>{Array.from({ length: 6 }, (_, index) => <span key={index}/>)}</div>
    </div>
    {children ?? <AdminLoadingState/>}
  </RouteFallback>;
}

export function AdminLoadingState({ label: given, overlay = false }: { label?: string; overlay?: boolean }) {
  const { t } = useLocale();
  const label = given ?? t.admin.shared.loadingWorkspace;
  const [lattice, setLattice] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const progress = window.setTimeout(() => setLattice(true), ADMIN_DURATION_MS.count * 2);
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => { window.clearTimeout(progress); window.clearTimeout(timer); };
  }, []);
  return <section className={`admin-loading-state ${overlay ? "admin-navigation-loading" : "admin-route-loading"}`} aria-label={label}>
    {lattice && <SectionLoader label={label} className="admin-loading-center" />}
    {slow && <div className="admin-loading-slow">
      <p role="status">{t.adminCatalogue.slow}</p>
      <button type="button" className="admin-link-button admin-link-secondary" onClick={() => window.location.reload()}>{t.adminCatalogue.reload}</button>
    </div>}
  </section>;
}

export function AdminState({ title, body, icon = "package", tone = "neutral", action, fillPage = true, compact = false, heading: Heading = "h2", cardless = false }: {
  cardless?: boolean; title: string; body: string; icon?: AdminIconName; tone?: "neutral" | "good" | "error";
  action?: ReactNode; fillPage?: boolean; compact?: boolean; heading?: "h1" | "h2";
}) {
  const titleId = useId();
  return <section aria-labelledby={titleId} className={`admin-state ${fillPage ? "admin-empty-fill" : ""} ${compact ? "admin-state-compact" : cardless ? "" : "admin-card"}`} data-tone={tone}>
    <div className="admin-state-content">
      <span className="admin-state-icon" aria-hidden="true"><AdminIcon name={icon} size={24} /></span>
      <Heading id={titleId}>{title}</Heading>
      <p role={tone === "error" ? "alert" : undefined}>{body}</p>
      {action && <div className="admin-state-actions">{action}</div>}
    </div>
  </section>;
}

export function AdminNotice({ children, tone = "error", onDismiss }: { children: ReactNode; tone?: "error" | "success" | "info"; onDismiss?: () => void }) {
  const dismissLabel = useLocale().t.admin.shared.dismissNotice;
  return <div className="admin-notice" data-tone={tone} role={tone === "error" ? "alert" : "status"}>
    <AdminIcon name={tone} />
    <div>{children}</div>
    {onDismiss && <button type="button" onClick={onDismiss} aria-label={dismissLabel}><AdminIcon name="close" size={16} /></button>}
  </div>;
}
