"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { useLocale } from "@/lib/i18n/client";
import { Icon, type IconName } from "@/components/ui/Icon";
import LatticeLoader from "@/components/ui/LatticeLoader";

export function AdminLoadingState({ label = "Loading workspace", overlay = false }: { label?: string; overlay?: boolean }) {
  const { t } = useLocale();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timer);
  }, []);
  return <section className={`admin-loading-state ${overlay ? "admin-navigation-loading" : "admin-route-loading"}`} aria-label={label}>
    <div className="admin-loading-center" role="status" aria-live="polite">
      <LatticeLoader decorative showTimer={false} cellSize={9} gap={4} shape="square" pattern="orbit" />
      <span>{label}<span aria-hidden="true">…</span></span>
    </div>
    {slow && <div className="admin-loading-slow">
      <p role="status">{t.adminCatalogue.slow}</p>
      <button type="button" className="admin-link-button admin-link-secondary" onClick={() => window.location.reload()}>{t.adminCatalogue.reload}</button>
    </div>}
  </section>;
}

export function AdminState({ title, body, icon = "package", tone = "neutral", action, fillPage = true, compact = false, heading: Heading = "h2", cardless = false }: {
  cardless?: boolean; title: string; body: string; icon?: IconName; tone?: "neutral" | "good" | "error";
  action?: ReactNode; fillPage?: boolean; compact?: boolean; heading?: "h1" | "h2";
}) {
  const titleId = useId();
  return <section aria-labelledby={titleId} className={`admin-state ${fillPage ? "admin-empty-fill" : ""} ${compact ? "admin-state-compact" : cardless ? "" : "admin-card"}`} data-tone={tone}>
    <div className="admin-state-content">
      <span className="admin-state-icon" aria-hidden="true"><Icon name={icon}/></span>
      <Heading id={titleId}>{title}</Heading>
      <p role={tone === "error" ? "alert" : undefined}>{body}</p>
      {action && <div className="admin-state-actions">{action}</div>}
    </div>
  </section>;
}

export function AdminNotice({ children, tone = "error", onDismiss }: { children: ReactNode; tone?: "error" | "success" | "info"; onDismiss?: () => void }) {
  return <div className="admin-notice" data-tone={tone} role={tone === "error" ? "alert" : "status"}>
    <Icon name={tone === "success" ? "check" : tone === "error" ? "close" : "clock"}/>
    <div>{children}</div>
    {onDismiss && <button type="button" onClick={onDismiss} aria-label="Dismiss notification"><Icon name="close"/></button>}
  </div>;
}
