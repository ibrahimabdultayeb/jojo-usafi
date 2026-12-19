import { StarBorder } from "@/components/ui/StarBorder";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "./Icon";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { showroomCopy } from "@/components/home/showroom-copy";
import "./recovery.css";

const paths = [
  ["laundry", "category=laundry-care", "ozone-15l"],
  ["kitchen", "need=kitchen", "chap-chap-750ml"],
  ["washroom", "category=washroom-and-surface-care", "quack-750ml"],
  ["housekeeping", "category=housekeeping", "multix-5l"],
  ["personal", "category=personal-care", "softi-500ml"],
] as const;

/** Provider-free recovery content, also safe when a root layout has failed. */
export function RecoverySurface({ locale, error = false, action }: {
  locale: Locale; error?: boolean; action?: ReactNode;
}) {
  const t = getDictionary(locale);
  const copy = showroomCopy(locale);
  const path = (url: string) => localePath(locale, url);
  return <section className="recovery" aria-labelledby="recovery-title">
    <div className="recovery-wrap">
      <div className="recovery-intro">
        <div>
          <p className="recovery-eyebrow">JOJO USAFI <span aria-hidden="true">/</span> {error ? t.recovery.pause : "404"}</p>
          <h1 id="recovery-title">{error ? t.recovery.title : t.notFound.title}</h1>
          <p className="recovery-body" role={error ? "alert" : undefined}>{error ? t.recovery.body : t.notFound.body}</p>
          <div className="recovery-actions">
            {action ?? <StarBorder as={Link} className="recovery-primary" href={path("/shop")}>{t.notFound.cta}<Icon name="arrowRight"/></StarBorder>}
            <Link className="recovery-secondary" href={path("/")}>{t.recovery.home}<Icon name="arrowUpRight"/></Link>
          </div>
          <Link className="recovery-contact" href={path("/contact")}>{t.recovery.contact}<Icon name="arrowUpRight"/></Link>
        </div>
        <div className="recovery-mark" aria-hidden="true">{error ? <Icon name="sync"/> : <span>404</span>}<i/><i/></div>
      </div>
      <nav className="recovery-paths" aria-labelledby="recovery-paths-title">
        <h2 id="recovery-paths-title">{t.recovery.browse}</h2>
        <div className="recovery-tiles">
          {paths.map(([theme, query, image], index) => <Link key={theme} className={`recovery-tile recovery-tile-${theme}`} href={`${path("/shop")}?${query}`}>
            <span className="recovery-tile-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <Image src={`/showroom/${image}.webp`} alt="" width={100} height={150}/>
            <span className="recovery-tile-label">{copy.categories[index][0]}<Icon name="arrowRight"/></span>
          </Link>)}
        </div>
      </nav>
    </div>
  </section>;
}
