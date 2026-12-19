import Link from "@/components/ui/LoadingLink";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { searchProducts } from "@/lib/catalogue/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { useState } from "react";
import { QuickProduct } from "./QuickProduct";

const key = "jojo-usafi.search.v1";
function historyTerms(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(stored) ? stored.filter(term => typeof term === "string").slice(0, 5) : [];
  } catch { return []; }
}

export function rememberSearch(query: string) {
  if (query.length < 2) return;
  const terms = historyTerms().filter(term => term.toLowerCase() !== query.toLowerCase());
  try { localStorage.setItem(key, JSON.stringify([query, ...terms].slice(0, 5))); } catch { /* Private browsing */ }
}

const chip = "inline-flex min-h-11 max-w-full items-center rounded-full border border-slate-200 px-4 text-sm font-bold [overflow-wrap:anywhere]";
export function MobileSearch({ query, categories, choose, close }: {
  query: string;
  categories: { key: string; label: string; href: string }[];
  choose: (term: string) => void;
  close: () => void;
}) {
  const { t, path } = useLocale();
  const { products, brandsById, categories: all } = useCatalogue();
  const [recent, setRecent] = useState(historyTerms);
  const words = t.mobileNav;
  // Show several needs before offering another scent from the same shelf.
  const sellers = products.filter(p => p.bestSeller);
  const firstPerCategory = sellers.filter((p, index) =>
    sellers.findIndex(item => item.categoryId === p.categoryId) === index);
  const popular = [...new Set([...firstPerCategory, ...sellers].map(p => p.family))].slice(0, 4);
  const results = query.length >= 2 ? searchProducts([...products], query, brandsById, all) : null;
  function terms(list: string[]) {
    return <div className="flex flex-wrap gap-2">{list.map(term =>
      <button key={term} type="button" className={chip} onClick={() => choose(term)}>{term}</button>)}</div>;
  }
  return (
    <div className="mobile-results space-y-3 text-slate-900">
      {results?.length ? <>
        <div>{results.slice(0, 6).map(product =>
          <QuickProduct key={product.sku} product={product} visit={() => { rememberSearch(query); close(); }}
            added={() => rememberSearch(query)} />)}</div>
        <button type="submit" className="min-h-12 w-full rounded-full bg-brand-700 px-4 font-bold text-white">
          {fill(results.length === 1 ? words.one : words.all, { count: results.length })}
        </button>
      </> : <>
        {results ? <h2 role="status" className="break-words">{fill(words.none, { query })}</h2> : <>
          {!!recent.length && <>
            <div className="flex items-center justify-between">
              <h2>{words.recent}</h2>
              <button type="button" className="min-h-11 min-w-11 font-bold text-brand-700"
                onClick={() => {
                  setRecent([]);
                  try { localStorage.removeItem(key); } catch { /* Storage blocked */ }
                }}>{words.clear}</button>
            </div>
            {terms(recent)}
          </>}
          {!!popular.length && <><h2>{words.popular}</h2>{terms(popular)}</>}
        </>}
        <h2>{t.header.shopByCategory}</h2>
        <div className="flex flex-wrap gap-2">{categories.map(item =>
          <Link key={item.key} href={item.href} onClick={close} className={chip + " bg-blue-50 text-brand-800"}>
            {item.label}
          </Link>)}</div>
        {results && <Link href={path("/contact")} onClick={close}
          className="flex min-h-12 items-center justify-center rounded-full bg-brand-700 font-bold text-white">{t.nav.contact}</Link>}
      </>}
    </div>
  );
}
