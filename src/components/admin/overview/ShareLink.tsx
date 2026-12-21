"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import GlideSelect from "@/components/ui/GlideSelect";
import { Segment } from "@/components/admin/kit/Segment";
import { Button } from "@/components/admin/ui";
import { CAMPAIGNS, isCampaign, type Campaign } from "@/lib/analytics/campaign";
import { shareLink, type SharePage } from "@/lib/admin/share-link";
import { localeName, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n";
import css from "./journey.module.css";

type Choice = { slug: string; name: string };
type Copy = Dictionary["journey"]["share"];
const COPIED_MS = 2500;
const noop = () => () => {};

/**
 * Share a tracked link (analytics plan W6, slice S14): pick where it will be posted,
 * the page and the language, then copy a storefront link carrying that `src` label.
 * `origin` is the shop's configured public address; without one (local or staging)
 * the address this admin is open on is used, which is the same app.
 */
export function ShareLink({ origin, locale, copy, labels, categories, products }: {
  origin: string | null; locale: Locale; copy: Copy; labels: Record<Campaign, string>;
  categories: Choice[]; products: Choice[];
}) {
  const here = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const base = origin ?? here;
  const [campaign, setCampaign] = useState<Campaign>("wa-status");
  const [kind, setKind] = useState<SharePage["kind"]>("shop");
  const [category, setCategory] = useState(categories[0]?.slug ?? "");
  const [product, setProduct] = useState(products[0]?.slug ?? "");
  const [language, setLanguage] = useState<Locale>(locale);
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const field = useRef<HTMLElement>(null);
  const ids = useId();

  const page: SharePage = kind === "shop" ? { kind } : { kind, slug: kind === "category" ? category : product };
  let link = "";
  try { if (base) link = shareLink(base, page, campaign, language); } catch { /* No page chosen yet. */ }
  // A changed choice makes an earlier confirmation stale.
  const done = copied !== null && copied === link;
  const refused = failed !== null && failed === link;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  /** Select the whole link, for a manual copy when the clipboard is refused. */
  function selectLink() {
    const node = field.current;
    if (node) window.getSelection()?.selectAllChildren(node);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setFailed(null);
      setCopied(link);
    } catch {
      field.current?.focus();
      selectLink();
      setCopied(null);
      setFailed(link);
    }
  }

  const choose = (options: Choice[]) => options.map(option => ({ value: option.slug, label: option.name }));
  const pages = [{ value: "shop", label: copy.pageShop },
    ...(categories.length ? [{ value: "category", label: copy.pageCategory }] : []),
    ...(products.length ? [{ value: "product", label: copy.pageProduct }] : [])];

  return <div className={css.share}>
    <p className={css.lead} data-lead>{copy.intro}</p>
    <label className={css.field}><span>{copy.place}</span>
      {/* A name renders GlideSelect's native mirror, so these match the filter controls above. */}
      <GlideSelect className={css.select} animateOptions ariaLabel={copy.place} name="share-place" value={campaign}
        onChange={value => { if (isCampaign(value)) setCampaign(value); }}
        options={CAMPAIGNS.map(value => ({ value, label: labels[value] }))}/>
    </label>
    <div className={css.destination} data-options={pages.length > 1}>
      <label className={css.field}><span>{copy.page}</span>
        <GlideSelect className={css.select} animateOptions ariaLabel={copy.page} name="share-page" value={kind}
          onChange={value => { if (value === "shop" || value === "category" || value === "product") setKind(value); }}
          options={pages}/>
      </label>
      {kind === "category" && <label className={css.field}><span>{copy.category}</span>
        <GlideSelect className={css.select} animateOptions ariaLabel={copy.category} name="share-category" value={category}
          onChange={setCategory} options={choose(categories)}/>
      </label>}
      {kind === "product" && <label className={css.field}><span>{copy.product}</span>
        <GlideSelect className={css.select} animateOptions ariaLabel={copy.product} name="share-product" value={product}
          onChange={setProduct} options={choose(products)}/>
      </label>}
    </div>
    <div className={css.field}>
      {/* The switch carries the same name for screen readers. */}
      <span aria-hidden="true">{copy.language}</span>
      <div className={css.choice}>
        <Segment label={copy.language} value={language} onChange={setLanguage}
          items={(["en", "sw"] as const).map(value => ({ value, label: localeName[value] }))}/>
      </div>
    </div>
    <div className={css.field}>
      <span id={ids + "link"}>{copy.link}</span>
      {/* Wraps instead of scrolling, so the whole link is always visible. */}
      <code ref={field} className={css.link} dir="ltr" tabIndex={0} aria-labelledby={ids + "link"}
        aria-describedby={refused ? ids + "status" : undefined} onFocus={selectLink}>{link}</code>
    </div>
    <div className={css.copy}>
      <Button variant="primary" icon={done ? "check" : "copy"} onClick={copyLink} disabled={!link}>
        <span className={css.copyLabel}>
          <span aria-hidden={done}>{copy.copy}</span>
          <span aria-hidden={!done}>{copy.copied}</span>
        </span>
      </Button>
      <p id={ids + "status"} role="status" data-failed={refused || undefined}>
        {refused ? copy.failed : <span className="sr-only">{done ? copy.copied : ""}</span>}
      </p>
    </div>
  </div>;
}
