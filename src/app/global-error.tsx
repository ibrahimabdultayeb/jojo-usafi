"use client";
import Link from "next/link";
import { useSyncExternalStore, useTransition } from "react";
import LatticeLoader from "@/components/ui/LatticeLoader";
import { RecoveryContent } from "@/components/ui/RecoverySurface";
import { sharedCopy } from "@/lib/i18n";
import "./globals.css";
import "@/views/showroom.css";

const subscribe = () => () => {};
const readPath = () => window.location.pathname;
const serverPath = () => "/";

/** Root failures cannot depend on the catalogue, router or locale providers. */
export default function GlobalError({ reset }: { reset: () => void }) {
  const pathname = useSyncExternalStore(subscribe, readPath, serverPath);
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");
  const locale = pathname === "/sw" || pathname.startsWith("/sw/") ? "sw" : "en";
  const t = sharedCopy(locale);
  const [pending, startTransition] = useTransition();
  const retry = <button className="recovery-primary" disabled={pending} aria-busy={pending} onClick={() => startTransition(reset)}>
    {pending && <LatticeLoader decorative showTimer={false} cellSize={4} gap={1.5} shape="square" pattern="orbit"/>}
    {pending ? t.common.loading : t.recovery.retry}
  </button>;
  return <html lang={locale}><head><title>{t.recovery.title} · Jojo Usafi</title><meta name="robots" content="noindex"/></head>
    <body className="jojo-storefront" style={{ margin: 0, background: admin ? "#0c1727" : "#0a1b3d" }}>
      <main style={{ minHeight: "100dvh" }}>
        {admin ? <section className="recovery" style={{ background: "#0c1727" }} aria-labelledby="global-error-title">
          <div className="recovery-wrap">
            <p className="recovery-eyebrow">JOJO USAFI</p>
            <h1 id="global-error-title">{t.recovery.adminTitle}</h1>
            <p role="alert" className="recovery-body">{t.recovery.adminBody}</p>
            <div className="recovery-actions">{retry}<Link className="recovery-secondary" href="/admin">{t.recovery.adminHome}</Link></div>
          </div>
        </section> : <RecoveryContent t={t} locale={locale} error action={retry}/>}
      </main>
    </body>
  </html>;
}
