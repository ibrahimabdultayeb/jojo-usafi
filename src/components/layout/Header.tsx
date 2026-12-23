"use client";

import { deferPanelNavigation, usePanelHistory } from "@/lib/a11y/panel-history";
import { useModalScrollLock } from "@/lib/a11y/use-modal-scroll-lock";
import "./mobile-navigation.css";
import { useHeaderScroll } from "./useHeaderScroll";
import { useMobileNavigation } from "./useMobileNavigation";
import { containModal, focusContent } from "@/lib/a11y/modal-focus";
import { MobileSearch, rememberSearch } from "./MobileSearch";
import { useSwipeClose } from "./useSwipeClose";
import { MobileDock } from "./MobileDock";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useLayoutEffect, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "@/components/ui/LoadingLink";
import { fullProductNameWith, searchProducts } from "@/lib/catalogue/format";
import { shopCategories } from "@/components/shop/shop-categories";
import { useShelf } from "@/lib/catalogue/use-shelf";
import { ShelfProgress } from "@/components/ui/ShelfProgress";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { Spinner } from "@/components/ui/Spinner";
import { Icon } from "@/components/ui/Icon";
import { restoreLanguagePosition } from "./language-position";
import { LanguageChooser } from "./LanguageGate";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import type { SiteLogo } from "@/lib/site-logo";
import { StaggeredMenu } from "@/components/layout/StaggeredMenu";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n";
import { stripLocale } from "@/lib/i18n/config";

type HeaderProps = { categoryOrder: readonly string[] | null; logo?: SiteLogo | null };

export function Header(props: HeaderProps) {
  const pathname = usePathname();
  // Only Shop is request-rendered with a search query. Keep the other routes
  // static and render the actual Shop value on the first paint, including Back.
  return stripLocale(pathname) === "/shop"
    ? <Suspense fallback={null}><ShopHeader {...props} pathname={pathname} /></Suspense>
    : <HeaderContent {...props} pathname={pathname} resultsTerm="" />;
}

function ShopHeader(props: HeaderProps & { pathname: string }) {
  const params = useSearchParams();
  return <HeaderContent {...props} resultsTerm={params.get("q")?.trim() ?? ""} />;
}

function HeaderContent({ categoryOrder, logo = null, pathname, resultsTerm }: HeaderProps & {
  pathname: string;
  resultsTerm: string;
}) {
  const router = useRouter();
  const { count, openCart, storageReady: hydrated, isOpen } = useCart();
  const { t, path, locale } = useLocale();
  const catalogue = useCatalogue();
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [menuOpen, setMenuOpen] = useState<boolean | "language">(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuOpener = useRef<HTMLButtonElement | null>(null);
  const lastPath = useRef(pathname);
  const searchOpener = useRef<HTMLButtonElement | null>(null);
  const [languageOpen, setLanguageOpen] = useState(false);
  usePanelHistory("language", languageOpen, setLanguageOpen);
  // An empty draft is a live edit. Closing discards it and reveals the route's value.
  const [draft, setDraft] = useState<string | null>(null);
  const searchOpen = draft !== null;
  const [displayedTerm, setPendingTerm] = useOptimistic(resultsTerm);
  const term = draft ?? displayedTerm;
  const setSearchOpen = useCallback((open: boolean) => {
    setDraft(current => open ? current ?? displayedTerm : null);
  }, [displayedTerm]);
  const [searching, startSearch] = useTransition();
  const mobile = useMobileNavigation();
  const checkout = stripLocale(pathname) === "/checkout";
  useHeaderScroll(pathname, checkout);
  const sheet = mobile && searchOpen;
  usePanelHistory("menu", Boolean(menuOpen), setMenuOpen);
  // The search sheet normally unmounts synchronously. A tapped tile needs
  // a paint for ArrowSwap to start. Release history, focus and the lock now,
  // leaving the inert sheet mounted until the browser starts the arrow.
  const [paintTap, setPaintTap] = useState(false);
  usePanelHistory("search", sheet, next => {
    setPaintTap(!next && !!form.current?.querySelector("[data-category-tile] [data-playing]"));
    setSearchOpen(next);
  });
  useLayoutEffect(() => {
    if (!paintTap) return;
    const arrow = form.current?.querySelector("[data-category-tile] [data-playing]");
    const finish = () => setPaintTap(false);
    // Chromium can dispatch animationstart several frames after the click.
    // Bound cleanup if the arrow disappears or motion is disabled mid-tap.
    const timeout = window.setTimeout(finish, 160);
    arrow?.addEventListener("animationstart", finish, { once: true });
    return () => {
      clearTimeout(timeout);
      arrow?.removeEventListener("animationstart", finish);
    };
  }, [paintTap]);
  const showSearch = searchOpen || paintTap;
  const swipe = useSwipeClose(() => setSearchOpen(false));
  useModalScrollLock(form, sheet, () => setSearchOpen(false));
  useLayoutEffect(() => {
    const panel = form.current;
    if (!sheet || !panel) return;
    const restore = containModal(panel, input.current);
    return () => {
      restore();
      const opener = searchOpener.current;
      searchOpener.current = null;
      // React restores the focused input during the commit on tablet layouts
      // where the same field stays mounted. Leave it before the next paint.
      queueMicrotask(() => {
        if (!panel.isConnected || panel.hasAttribute("aria-modal")) return;
        if (opener?.getClientRects().length) opener.focus({ preventScroll: true });
        else if (panel.contains(document.activeElement)) focusContent();
      });
    };
  }, [sheet]);

  useLayoutEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      setMenuOpen(false);
      setDraft(null);
      return;
    }
    return restoreLanguagePosition(() => {
      const opener = document.querySelector<HTMLButtonElement>('[data-qa="mobile-dock"] [data-qa-anchor="menu"]');
      menuOpener.current = opener?.offsetWidth ? opener : menuButton.current;
      menuOpener.current?.focus({ preventScroll: true });
      setMenuOpen("language");
    });
  }, [pathname]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key !== "/" || event.defaultPrevented || event.ctrlKey || event.metaKey ||
          event.altKey || event.isComposing || document.querySelector('dialog[open], [aria-modal="true"]')) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable ||
          target.closest('input, textarea, select, [role="textbox"], [role="combobox"]'))) return;
      event.preventDefault();
      setSearchOpen(true);
      input.current?.focus();
    }
    function outside(event: PointerEvent) {
      // A swipe can start behind the sheet during its entrance.
      if (sheet) return;
      if (!form.current?.contains(event.target as Node) && !toggle.current?.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("keydown", shortcut);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", shortcut);
      document.removeEventListener("pointerdown", outside);
    };
  }, [sheet, setSearchOpen]);

  useEffect(() => {
    if (searchOpen && !mobile) input.current?.focus();
  }, [searchOpen, mobile]);

  // A phone keyboard can resize just the visual viewport, leaving dvh unchanged.
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = form.current;
    if (!searchOpen || !element || !viewport) return;
    const mobile = matchMedia("(max-width: 1023.98px)");
    const clear = () => {
      element.style.removeProperty("--keyboard-height");
      element.style.removeProperty("--keyboard-top");
    };
    const measure = () => {
      if (!mobile.matches) return clear();
      element.style.setProperty("--keyboard-height", viewport.height + "px");
      element.style.setProperty("--keyboard-top", viewport.offsetTop + "px");
    };
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
      clear();
    };
  }, [searchOpen]);

  const query = term.trim();
  const search = useShelf(showSearch ? "mode=search" : null);
  const links = !showSearch ? [] : query && !mobile
    ? searchProducts(search.products, query, catalogue.brandsById, catalogue.categories)
      .slice(0, 8).map(product => ({
        key: product.sku, label: fullProductNameWith(product, catalogue.brandsById.get(product.brandId)),
        href: path(`/product/${product.slug}`),
      }))
    : shopCategories(catalogue.categories, locale, catalogue.kitchenAvailable, categoryOrder)
      .map(({ key, label, filter }) => ({ key, label, href: path("/shop") + "?" + filter + "=" + encodeURIComponent(key) }));

  function dismiss() {
    if (mobile) return setSearchOpen(false);
    if (toggle.current?.offsetWidth) toggle.current.focus();
    else input.current?.focus();
    setSearchOpen(false);
  }

  function clearSearch() {
    if (!sheet && resultsTerm) {
      dismiss();
      // Keep the old URL from refilling the input while the results refresh.
      startSearch(() => {
        setPendingTerm("");
        router.push(path("/shop"), { scroll: false });
      });
    } else {
      setDraft("");
      input.current?.focus();
    }
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const q = term.trim();
    if (sheet) rememberSearch(q);
    const navigate = () => startSearch(() => {
      router.push(q ? `${path("/shop")}?q=${encodeURIComponent(q)}` : path("/shop"));
      setSearchOpen(false);
    });
    if (!sheet || !deferPanelNavigation(navigate)) navigate();
  }

  const searchFields = <>
    <div className="search-pill">
      <Icon name="search" className="size-5 shrink-0 text-slate-600" />
      <input
        ref={input} value={term} type="search" enterKeyHint="search"
        onFocus={() => setSearchOpen(true)}
        onClick={() => setSearchOpen(true)}
        onChange={event => setDraft(event.target.value)}
        placeholder={t.header.searchPlaceholder}
        aria-label={t.header.searchLabel}
        aria-keyshortcuts="/"
        className="min-w-0 flex-1 text-base placeholder:text-slate-600 md:text-sm"
      />
      {searching ? <Spinner /> : term ? (
        <button type="button" aria-label={t.header.clearSearch}
          onClick={clearSearch}
          className="grid size-9 place-items-center rounded-full hover:bg-slate-100">
          <Icon name="close" className="size-4" />
        </button>
      ) : <kbd aria-hidden="true" className="mr-2 hidden rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-600 md:block">/</kbd>}
    </div>
    <button type="button" onClick={dismiss} aria-label={t.header.closeDrawer}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-slate-100 md:hidden">
      <Icon name="close" className="size-5" />
    </button>
  </>;

  return (
    <>
      <header data-compact={!checkout || undefined} className="showroom-header sticky top-0 z-40 w-full">
        <div className="showroom-wrap showroom-header-row flex items-center">
          <Logo logo={logo} />

          {!checkout && <button type="button" className="nav-search-trigger" aria-label={t.header.searchLabel}
            data-qa-anchor="search-toggle" aria-haspopup="dialog" aria-expanded={sheet}
            onClick={event => { searchOpener.current = event.currentTarget; setSearchOpen(true); }}>
            <Icon name="search" className="size-5 shrink-0" />
            <span dir="auto">{term || t.header.searchPlaceholder}</span>
          </button>}
          <form
            ref={form}
            {...swipe}
            tabIndex={sheet ? -1 : undefined}
            aria-modal={sheet || undefined}
            aria-label={sheet ? t.header.searchLabel : undefined}
            onSubmit={submitSearch}
            onClick={event => { if (sheet && event.target === event.currentTarget) dismiss(); }}
            data-qa-anchor="search"
            className="showroom-header-search"
            inert={paintTap}
            data-open={showSearch || undefined}
            role={sheet ? "dialog" : "search"} aria-busy={searching}
            onBlur={event => {
              if (sheet) return;
              if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== toggle.current)
                setSearchOpen(false);
            }}
            onKeyDown={event => {
              if (event.key === "Escape") {
                event.preventDefault();
                dismiss();
              }
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              if (event.defaultPrevented || event.nativeEvent.isComposing) return;
              event.preventDefault();
              setSearchOpen(true);
              const links = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(sheet ? ".mobile-results a, .mobile-results button:enabled:not([inert] *)" : "a"));
              if (sheet) {
                const index = links.indexOf(event.target as HTMLElement);
                const step = event.key === "ArrowDown" ? 1 : -1;
                (index < 0 ? links.at(step === 1 ? 0 : -1) : links[index + step])?.focus();
                if (index >= 0 && !links[index + step]) input.current?.focus();
                return;
              }
              (event.key === "ArrowDown" ? links[0] : links.at(-1))?.focus();
            }}
          >
            {sheet || paintTap ? (
              <div className="nav-search-surface">
                {searchFields}
                <MobileSearch key={query} search={search} query={query} categories={links} close={dismiss}
                  choose={value => { setDraft(value); input.current?.focus(); }} />
              </div>
            ) : <>
              {searchFields}
              {searchOpen && query && search.status !== "ready" && (
                <div className="search-categories"><ShelfProgress status={search.status} retry={search.retry} /></div>
              )}
              {links.length > 0 && (
                <nav className="search-categories" aria-label={query ? t.header.searchLabel : t.header.shopByCategory}>
                  {!query && <p className="px-3 py-2 text-xs font-bold text-slate-600">{t.header.shopByCategory}</p>}
                  <AnimatedList stationary navigation fade="self" className="max-h-[calc(100dvh-215px)] overflow-y-auto overscroll-contain">
                    {links.map(({ key, href, label }) => (
                      <Link key={key} href={href}
                        onClick={() => setSearchOpen(false)}
                        className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold hover:bg-blue-50 focus:bg-blue-50 focus-visible:-outline-offset-2">
                        {label}
                      </Link>
                    ))}
                  </AnimatedList>
                </nav>
              )}
            </>}
          </form>

          {checkout && <div className="flex-1 md:hidden" />}

          <div className="showroom-header-actions flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageSwitcher className="showroom-language inline-flex" anchor="language" />

            {checkout && <button
              type="button"
              ref={toggle}
              onClick={event => { searchOpener.current = event.currentTarget; setSearchOpen(!searchOpen); }}
              aria-expanded={searchOpen}
              aria-label={t.header.searchLabel}
              data-qa-anchor="search-toggle"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 md:hidden"
            >
              <Icon name={searchOpen ? "close" : "search"} className="h-5 w-5" />
            </button>}

            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              onClick={event => {
                // WebKit leaves clicked buttons unfocused. Give the dialog a
                // return target even when the opener was tapped on a tablet.
                if (mobile) event.currentTarget.focus({ preventScroll: true });
                openCart();
              }}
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
              onClick={event => {
                menuOpener.current = event.currentTarget;
                if (mobile) menuOpener.current.focus({ preventScroll: true });
                setMenuOpen(true);
              }}
              aria-label={t.header.openMenu}
              ref={menuButton}
              aria-expanded={Boolean(menuOpen)}
              aria-haspopup="dialog"
              data-qa-anchor="menu"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#dbeafe] text-[#163f7d] transition-colors hover:bg-[#b7d6ff] focus-visible:bg-[#b7d6ff] motion-reduce:transition-none"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileDock onMenu={button => { menuOpener.current = button; setMenuOpen(true); }} />
      <LanguageChooser fromMenu open={languageOpen} onClose={() => setLanguageOpen(false)} />
      <StaggeredMenu onLanguage={() => setLanguageOpen(true)} key={sheet || languageOpen || isOpen ? "transferred" : "menu"} mobile={mobile}
        onSearch={() => { searchOpener.current = menuOpener.current; setSearchOpen(true); }} logo={logo} categoryOrder={categoryOrder} open={Boolean(menuOpen)} restoreLanguage={menuOpen === "language"} onClose={() => setMenuOpen(false)} />
    </>
  );
}
