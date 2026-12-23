import Link from "@/components/ui/LoadingLink";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import type { useShelf } from "@/lib/catalogue/use-shelf";
import { ShelfProgress } from "@/components/ui/ShelfProgress";
import { searchProducts } from "@/lib/catalogue/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { useState } from "react";
import { groupFamilies } from "@/lib/catalogue/families";
import { NavCategories } from "./NavCategories";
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
export function MobileSearch({ query, search, categories, choose, close }: {
  search: ReturnType<typeof useShelf>;
  query: string;
  categories: { key: string; label: string; href: string }[];
  choose: (term: string) => void;
  close: () => void;
}) {
  const { t, path } = useLocale();
  const { products } = search;
  const { brandsById, categories: all } = useCatalogue();
  const [recent, setRecent] = useState(historyTerms);
  const words = t.mobileNav;
  if (search.status !== "ready") return (
    <div className="mobile-results">
      <ShelfProgress status={search.status} retry={search.retry} />
      {!query && <NavCategories links={categories} close={close} />}
    </div>
  );
  const families = groupFamilies(query ? searchProducts([...products], query, brandsById, all) : [...products]);
  const rows = query ? families.slice(0, 8) : families.filter(family => family.bestSeller).slice(0, 4);
  function terms(list: string[]) {
    return <div className="flex flex-wrap gap-2">{list.map(term =>
      <button key={term} type="button" className={chip} onClick={() => choose(term)}>{term}</button>)}</div>;
  }
  return (
    <div className="mobile-results">
      {!query && !!rows.length && <h2 className="nav-section">{words.popular}</h2>}
      {rows.map(family => {
        const product = family.sizes.find(size => size.sku === family.defaultSku)!;
        return <QuickProduct key={family.id} product={product} visit={() => { rememberSearch(query); close(); }}
          added={() => rememberSearch(query)} />;
      })}
      {query && (rows.length ? (
        <button type="submit" className="shop-btn shop-btn-second mt-4 w-full">
          {fill(families.length === 1 ? words.one : words.all, { count: families.length })}
        </button>
      ) : <h2 role="status" className="nav-section break-words">{fill(words.none, { query })}</h2>)}
      {(!query || !rows.length) && <NavCategories links={categories} close={close} />}
      {query && !rows.length && <Link href={path("/contact")} onClick={close}
        className="shop-btn mt-4 w-full">{t.nav.contact}</Link>}
      {!query && !!recent.length && <>
        <div className="mt-3 flex items-center justify-between">
          <h2 className="nav-section">{words.recent}</h2>
          <button type="button" className="shop-btn shop-btn-third" onClick={() => {
            setRecent([]);
            try { localStorage.removeItem(key); } catch { /* Storage blocked */ }
          }}>{words.clear}</button>
        </div>
        {terms(recent)}
      </>}
    </div>
  );
}
