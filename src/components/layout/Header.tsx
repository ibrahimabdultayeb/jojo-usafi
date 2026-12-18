"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useTransition, type FormEvent } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { Icon } from "@/components/ui/Icon";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import { StaggeredMenu } from "@/components/layout/StaggeredMenu";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n";
import { stripLocale } from "@/lib/i18n/config";

/** Keep the editable field aligned with navigation, including Back and clearing filters. */
function SearchTermSync({ onChange }: { onChange: (term: string) => void }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const query = stripLocale(pathname) === "/shop" ? params.get("q") ?? "" : "";
  useEffect(() => { onChange(query); }, [query, onChange]);
  return null;
}

/**
 * Floating layer: `z-40` — sticky, and below anything that floats over content.
 */
export function Header({ categoryOrder }: { categoryOrder: readonly string[] | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { count, openCart, hydrated } = useCart();
  const { t, path } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, startSearch] = useTransition();
  const [term, setTerm] = useState("");

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const q = term.trim();
    startSearch(() => {
      router.push(q ? `${path("/shop")}?q=${encodeURIComponent(q)}` : path("/shop"));
      setSearchOpen(false);
    });
  }

  return (
    <>
      <Suspense fallback={null}><SearchTermSync onChange={setTerm} /></Suspense>
      <header className="showroom-header sticky top-0 z-40 w-full">
        <div className="showroom-wrap showroom-header-row flex items-center">
          <Logo />

          <form
            onSubmit={submitSearch}
            data-qa-anchor="search"
            className="showroom-header-search relative hidden md:block"
            role="search" aria-busy={searching}
          >
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-0 h-[19px] w-[19px] -translate-y-1/2 text-slate-500"
            />
            {searching && <span className="absolute right-1 top-3"><Spinner /></span>}
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              type="search"
              placeholder={t.header.searchPlaceholder}
              aria-label={t.header.searchLabel}
              className="min-h-11 w-full py-2 pl-7 pr-7 text-sm placeholder:text-slate-500"
            />
          </form>

          <div className="flex-1 md:hidden" />

          <div className="showroom-header-actions flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageSwitcher className="showroom-language inline-flex" anchor="language" />

            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-expanded={searchOpen}
              aria-label={t.header.searchLabel}
              data-qa-anchor="search-toggle"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 md:hidden"
            >
              <Icon name={searchOpen ? "close" : "search"} className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={openCart}
              aria-label={t.meta.cartTitle + ", " + fill(count === 1 ? t.cart.itemsOne : t.cart.itemsMany, { count })}
              data-qa-anchor="cart"
              className="showroom-cart-button relative flex h-11 w-11 items-center justify-center rounded-xl text-white transition-colors"
            >
              <Icon name="bag" className="h-5 w-5" />
              {hydrated && count > 0 && (
                <span key={count} className="cart-count-feedback absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[11px] font-black text-white ring-2 ring-white">
                  {count}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t.header.openMenu}
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              data-qa-anchor="menu"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </div>
        </div>

        {searchOpen && (
          <form onSubmit={submitSearch} className="shell fade-in pb-3 md:hidden" role="search">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              {searching && <span className="absolute right-4 top-4"><Spinner /></span>}
              <input
                autoFocus
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                type="search"
                placeholder={t.header.searchPlaceholder}
                aria-label={t.header.searchLabel}
                className="h-12 w-full rounded-full border border-slate-200 bg-slate-50 pr-5 pl-11 text-base font-semibold placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none"
              />
            </div>
          </form>
        )}
      </header>

      <StaggeredMenu categoryOrder={categoryOrder} open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
