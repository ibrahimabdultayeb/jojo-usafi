import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { showroomCopy } from "@/components/home/showroom-copy";
import { CategoryTile } from "./CategoryTile";
import "./recovery.css";

// The five Shop By Need paths, in the slides' order (labels: showroomCopy().categories).
const paths = [
  ["laundry-care", "category=laundry-care"],
  ["kitchen", "need=kitchen"],
  ["washroom-and-surface-care", "category=washroom-and-surface-care"],
  ["housekeeping", "category=housekeeping"],
  ["personal-care", "category=personal-care"],
] as const;

/** Provider-free recovery content, also safe when a root layout has failed. */
type RecoveryProps = { locale: Locale; error?: boolean; action?: ReactNode };
type Copy = Pick<ReturnType<typeof getDictionary>, "notFound" | "recovery">;

export function RecoverySurface(props: RecoveryProps) {
  return <RecoveryContent {...props} t={getDictionary(props.locale)} />;
}

export function RecoveryContent({ locale, error = false, action, t }: RecoveryProps & { t: Copy }) {
  const copy = showroomCopy(locale);
  const path = (url: string) => localePath(locale, url);
  return <section className="recovery" data-not-found={!error || undefined} aria-labelledby="recovery-title">
    <div className="recovery-wrap">
      <div className="recovery-intro">
        <div>
          <p className="recovery-eyebrow">JOJO USAFI <span aria-hidden="true">/</span> {error ? t.recovery.pause : "404"}</p>
          <h1 id="recovery-title">{error ? t.recovery.title : t.notFound.title}</h1>
          <p className="recovery-body" role={error ? "alert" : undefined}>{error ? t.recovery.body : t.notFound.body}</p>
          <div className="recovery-actions">
            {action ?? <Link className="storefront-action recovery-primary" href={path("/shop")}>{t.notFound.cta}<Icon name="arrowRight"/></Link>}
            <Link className="recovery-secondary" href={path("/")}>{t.recovery.home}<Icon name="arrowUpRight"/></Link>
          </div>
          <Link className="recovery-contact" href={path("/contact")}>{t.recovery.contact}<Icon name="arrowUpRight"/></Link>
        </div>
        <div className="recovery-mark" aria-hidden="true">{error ? <Icon name="sync"/> : <span>404</span>}<i/><i/></div>
      </div>
      <nav className="recovery-paths" aria-labelledby="recovery-paths-title">
        <h2 id="recovery-paths-title">{t.recovery.browse}</h2>
        {/* Category tiles, no product photos (owner, 23 Dec 2026). */}
        <div className="recovery-tiles">
          {paths.map(([category, query], index) => (
            <CategoryTile key={category} category={category} label={copy.categories[index][0]}
              href={`${path("/shop")}?${query}`} />
          ))}
        </div>
      </nav>
    </div>
  </section>;
}
