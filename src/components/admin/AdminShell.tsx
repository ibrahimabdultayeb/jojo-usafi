"use client";

import { AdminToastProvider } from "./motion/Toast";

import { fill, localeTag, type Dictionary } from "@/lib/i18n";
import { useAdminCopy, useAdminLocale } from "./AdminLocale";
import { adminTitle } from "@/lib/admin/page-title";
import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import { usePathname } from "next/navigation";
import { Fragment, createContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AdminIcon, type AdminIconName } from "./kit/AdminIcon";
import { Spinner } from "@/components/ui/Spinner";
import { can, type Role, type Capability } from "@/lib/admin/permissions";
import { signOutAction } from "@/app/(admin)/admin/sign-in/actions";
import { SidebarTooltip } from "./SidebarTooltip";
import { BranchedMenu, type BranchLink, adminPathActive as isActive } from "./BranchedMenu";
import { GlideIndicator } from "./motion/GlideIndicator";
import { Appear } from "./motion/Appear";
import { Sheet } from "./ui";
import { NavigationFeedbackProvider, useNavigationFeedback } from "@/components/ui/NavigationFeedback";
import { AdminLoadingState } from "./AdminState";

interface NavItem { href: string; key: keyof Dictionary["admin"]["shell"]["nav"]; icon: AdminIconName; capability?: Capability }
const OPERATIONS: NavItem[] = [
  { href: "/admin", key: "overview", icon: "overview" },
  { href: "/admin/orders", key: "orders", icon: "orders", capability: "orders.view" },
  { href: "/admin/order-issues", key: "issues", icon: "orderIssues", capability: "orders.view" },
  { href: "/admin/products", key: "products", icon: "products", capability: "products.view" },
  { href: "/admin/inventory", key: "inventory", icon: "inventory", capability: "products.view" },
  { href: "/admin/customers", key: "customers", icon: "customers", capability: "customers.view" },
  { href: "/admin/more/analytics", key: "reports", icon: "reports", capability: "analytics.view" },
];
const MANAGEMENT: NavItem[] = [
  { href: "/admin/more/delivery-zones", key: "zones", icon: "deliveryZones", capability: "delivery.manage" },
  { href: "/admin/more/catalogue-sync", key: "sync", icon: "catalogueSync", capability: "catalogue.sync" },
  { href: "/admin/more/media", key: "media", icon: "mediaLibrary", capability: "products.view" },
  { href: "/admin/more/staff", key: "team", icon: "team", capability: "staff.manage" },
  { href: "/admin/more/settings", key: "settings", icon: "storeSettings", capability: "settings.socials" },
  { href: "/admin/more/activity", key: "activity", icon: "activityLog", capability: "orders.view" },
  { href: "/admin/more/website", key: "website", icon: "website", capability: "website.manage" },
];
const BARE_ROUTES = ["/admin/sign-in", "/admin/setup", "/admin/forgot-password", "/admin/set-password"];
/** Sign-in, setup and password screens: no workspace shell around them. */
export const isBareAdminRoute = (pathname: string) => BARE_ROUTES.some(route => pathname === route || pathname.startsWith(`${route}/`));
export const AdminRoleContext = createContext<Role>("order_staff");
export interface ShellStaff { name: string; role: Role }
function initialsOf(name: string) { return name.trim().split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase(); }
function SignOutButton({ label, showLabel }: { label: string; showLabel: boolean }) {
  const { pending } = useFormStatus();
  return <button className="admin-signout" type="submit" aria-label={label} data-sidebar-tip={showLabel ? undefined : label} disabled={pending} aria-busy={pending}>{pending ? <Spinner /> : <AdminIcon name="signOut" />}{showLabel && label}</button>;
}
export function AdminShell({ children, staff, newOrders = 0, openIssues = 0, initialCollapsed = false }: { children: ReactNode; staff?: ShellStaff | null; newOrders?: number; openIssues?: number; initialCollapsed?: boolean }) {
  const pathname = usePathname();
  if (isBareAdminRoute(pathname)) return <>{children}</>;
  return <NavigationFeedbackProvider><WorkspaceShell staff={staff} newOrders={newOrders} openIssues={openIssues} initialCollapsed={initialCollapsed}>{children}</WorkspaceShell></NavigationFeedbackProvider>;
}
/** Next replaces the route subtree before its data finishes streaming. Retain
 * only a non-interactive visual layer across that commit, never a live page. */
function useRouteMotion(pathname: string) {
  const route = useRef<HTMLDivElement>(null);
  const previous = useRef(pathname);
  const snapshot = useRef<HTMLElement | null>(null);
  const positions = useRef(new Map<string, number>());
  const returning = useRef(false);

  useLayoutEffect(() => {
    const root = route.current!;
    let key = location.pathname + location.search;
    let lastY = window.scrollY;
    const track = () => {
      if (returning.current) return;
      key = location.pathname + location.search;
      lastY = window.scrollY;
    };
    const save = () => positions.current.set(key, window.scrollY);
    function restore(target: URL) {
      if (target.pathname === previous.current || returning.current) return;
      positions.current.set(key, lastY);
      snapshot.current = null;
      returning.current = true;
      root.setAttribute("data-restoring", "");
      key = target.pathname + target.search;
    }
    // The browser may commit a cached route before popstate listeners run.
    const traverse = (event: NavigateEvent) => {
      if (event.navigationType === "traverse") restore(new URL(event.destination.url));
    };
    const pop = () => restore(new URL(location.href));
    const leave = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target || link.origin !== location.origin || (!link.pathname.startsWith("/admin/") && link.pathname !== "/admin")) return;
      if (link.pathname === location.pathname) return;
      key = location.pathname + location.search;
      save();
      returning.current = false;
      root.removeAttribute("data-restoring");
      const rect = root.getBoundingClientRect();
      const copy = root.cloneNode(true) as HTMLElement;
      copy.inert = true;
      copy.setAttribute("aria-hidden", "true");
      copy.querySelectorAll("[name]").forEach(el => el.removeAttribute("name"));
      copy.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      copy.classList.add("admin-route-out");
      Object.assign(copy.style, { top: rect.top + "px", left: rect.left + "px",
        width: rect.width + "px", height: rect.height + "px" });
      snapshot.current = copy;
    };
    window.navigation?.addEventListener("navigate", traverse);
    window.addEventListener("scroll", track, { passive:true });
    window.addEventListener("popstate", pop, true);
    document.addEventListener("click", leave, true);
    return () => {
      window.navigation?.removeEventListener("navigate", traverse);
      window.removeEventListener("scroll", track);
      window.removeEventListener("popstate", pop, true);
      document.removeEventListener("click", leave, true);
    };
  }, []);

  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    const root = route.current!;
    const copy = snapshot.current;
    snapshot.current = null;
    if (copy) {
      copy.style.opacity = getComputedStyle(root).opacity;
      root.closest(".admin-workspace")?.append(copy);
      Promise.allSettled(copy.getAnimations().map(a => a.finished)).then(() => copy.remove());
    }

    const restore = returning.current;
    const y = positions.current.get(location.pathname + location.search);
    let frame = 0;
    // A streamed heading may arrive after the pathname or a sheet's focus return.
    const observer = new MutationObserver(arrive);
    function arrive() {
      const title = root.querySelector<HTMLElement>("h1");
      if (!title || !title.getClientRects().length ||
          document.querySelector(".admin-dialog-overlay:not([inert]) .admin-sheet-navigation")) return;
      observer.disconnect();
      title.tabIndex = -1;
      title.focus({ preventScroll:true });
      if (!restore) return;
      let passes = 0;
      function settle() {
        if (y !== undefined) window.scrollTo({ top:y, behavior:"instant" });
        // IntersectionObserver can start row animations a frame after mounting.
        for (const a of root.getAnimations({ subtree:true })) {
          if (a.effect?.getComputedTiming().iterations === 1) a.finish();
        }
        if (++passes < 4) frame = requestAnimationFrame(settle);
        else {
          returning.current = false;
          root.removeAttribute("data-restoring");
        }
      }
      settle();
    }
    observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:["inert"] });
    arrive();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [pathname]);

  return route;
}

function WorkspaceShell({ children, staff, newOrders, openIssues, initialCollapsed }: { children: ReactNode; staff?: ShellStaff | null; newOrders: number; openIssues: number; initialCollapsed: boolean }) {
  const navigation = useNavigationFeedback();
  const pathname = usePathname();
  const route = useRouteMotion(pathname);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [rail, setRail] = useState(initialCollapsed);
  const sidebar = useRef<HTMLElement>(null);
  const [sidebarReady, setSidebarReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    // Migrate the older local preference once. Subsequent server renders read
    // the cookie, so a collapsed sidebar doesn't first expand on every reload.
    if (!document.cookie.split("; ").some(cookie => cookie.startsWith("jojo_admin_sidebar_collapsed="))) {
      try {
        const saved = localStorage.getItem("jojo.admin.sidebar.collapsed") === "true";
        setCollapsed(saved);
        setRail(saved);
        document.cookie = `jojo_admin_sidebar_collapsed=${saved}; Path=/admin; SameSite=Lax; Max-Age=31536000`;
      } catch { /* Navigation still works with storage disabled. */ }
    }
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setSidebarReady(true)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, []);
  // Persist the choice immediately. Commit the layout only once per toggle,
  // after the expanded labels have faded. Reversing cancels the pending swap.
  useLayoutEffect(() => {
    if (!collapsed || rail) return;
    const nav = sidebar.current?.querySelector(".admin-nav-overview span");
    let cancelled = false;
    Promise.allSettled(nav?.getAnimations().map(a => a.finished) ?? []).then(() => {
      if (!cancelled) setRail(true);
    });
    return () => { cancelled = true; };
  }, [collapsed, rail]);

  // The menu can change height without a window resize when sections fold.
  useLayoutEffect(() => {
    const nav = sidebar.current?.querySelector("nav");
    if (!nav) return;
    const update = () => {
      nav.toggleAttribute("data-above", nav.scrollTop > 1);
      nav.toggleAttribute("data-below", nav.scrollHeight - nav.clientHeight - nav.scrollTop > 1);
    };
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    for (const group of nav.children) observer.observe(group);
    nav.addEventListener("scroll", update);
    update();
    return () => {
      nav.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const locale = useAdminLocale();
  const dictionary = useAdminCopy();
  const t = dictionary.admin.shell;
  const [brand, brandEnd] = dictionary.footer.company.toUpperCase().split(" ");
  const role = staff?.role ?? "order_staff";
  const roleLabel = adminTitle(dictionary.adminToolbar[role]);
  const account = staff ? `${staff.name} · ${roleLabel}` : "";

  // Both desktop modes and the phone Sheet share the same permission-filtered labels.
  const allowed = ({ capability }: NavItem) => !capability || can(role, capability);
  function localize(item: NavItem): BranchLink {
    const label = t.nav[item.key];
    const count = item.key === "orders" ? newOrders : item.key === "issues" ? openIssues : undefined;
    const countLabel = item.key === "issues" ? t.openIssues : count === 1 ? t.newOrder : t.newOrders;
    return {
      href: item.href, icon: item.icon, label, count,
      accessibleLabel: count ? fill(countLabel, { label, count }) : undefined,
    };
  }
  const operations = OPERATIONS.filter(allowed).map(localize);
  const sections = [
    { id: "operations", label: t.operations, items: operations.filter(item => item.href !== "/admin") },
    { id: "management", label: t.management, items: MANAGEMENT.filter(allowed).map(localize) },
  ].filter(section => section.items.length);
  const mobile: BranchLink[] = [
    ...operations.filter(item => !["/admin/order-issues", "/admin/inventory", "/admin/more/analytics"].includes(item.href)),
    { href: "/admin/more", label: t.nav.more, icon: "more" },
  ];
  const toggleLabel = collapsed ? t.expand : t.collapse;
  const section = [...OPERATIONS, ...MANAGEMENT].find(item => isActive(pathname, item.href));
  const title = pathname === "/admin/more/analytics/website-journey" ? dictionary.journey.title
    : pathname === "/admin/more/analytics/regular-customers" ? dictionary.adminRhythm.title
    : pathname === "/admin/more/analytics/reorder" ? dictionary.admin.more.items.reorder.label
    : pathname === "/admin/more/analytics/progress" ? dictionary.adminProgress.page.title
    : pathname === "/admin/products/cost-prices" ? adminTitle(dictionary.adminCosts.bulk)
    : pathname.startsWith("/admin/products/") ? dictionary.admin.products.edit
    : section ? t.nav[section.key] : t.nav.more;
  const toggleSidebar = () => {
    const next = !collapsed;
    setCollapsed(next);
    if (!next) setRail(false);
    try { localStorage.setItem("jojo.admin.sidebar.collapsed", String(next)); } catch { /* Keep the in-memory preference. */ }
    document.cookie = `jojo_admin_sidebar_collapsed=${next}; Path=/admin; SameSite=Lax; Max-Age=31536000`;
  };
  const overview = <Link href="/admin" className="admin-nav-overview" aria-current={pathname === "/admin" ? "page" : undefined} onClick={() => setMobileOpen(false)}><AdminIcon name="overview"/><span>{t.nav.overview}</span></Link>;
  return <AdminToastProvider locale={locale}><div className="admin-workspace" data-sidebar-collapsed={rail} data-folding={collapsed && !rail} data-sidebar-ready={sidebarReady}>
    <a className="admin-skip" href="#admin-content">{t.skip}</a>
    <aside ref={sidebar} className="admin-sidebar" aria-label={t.sidebar} lang={localeTag[locale]}>
      <div className="admin-sidebar-top">
        <button type="button" className="admin-sidebar-toggle" onClick={toggleSidebar} aria-expanded={!collapsed} aria-controls="admin-sidebar-navigation" aria-label={toggleLabel} data-sidebar-tip={toggleLabel}><AdminIcon name={collapsed ? "expand" : "collapse"}/></button>
        <Link href="/admin" className="admin-brand" aria-label={fill(t.brandLink, { brand: dictionary.footer.company })}><Image src="/showroom/jojo-usafi.webp" alt="" width={40} height={40}/><span><strong>{brand} <b>{brandEnd}</b></strong>{" "}<small>{t.staffWorkspace}</small></span></Link>
      </div>
      <nav id="admin-sidebar-navigation" aria-label={t.navigation} className="admin-sidebar-nav">
        <div className="admin-expanded-navigation">
          <Link href="/admin" className="admin-nav-overview" aria-current={pathname === "/admin" ? "page" : undefined}>
            <AdminIcon name="overview"/><span>{t.nav.overview}</span>
          </Link>
          <BranchedMenu sections={sections} pathname={pathname} compact/>
        </div>
        <div className="admin-rail-navigation">
          <GlideIndicator active={pathname} selector='a[aria-current="page"]' />
          <Link href="/admin" className="admin-rail-link" aria-current={pathname === "/admin" ? "page" : undefined}
            aria-label={t.nav.overview} data-sidebar-tip={t.nav.overview}><AdminIcon name="overview"/></Link>
          {sections.map(group => (
            <Fragment key={group.id}>
              <span className="admin-rail-divider" aria-hidden />
              {group.items.map(item => (
                <Link key={item.href} href={item.href} className="admin-rail-link"
                  aria-label={item.accessibleLabel ?? item.label}
                  data-sidebar-tip={item.label} aria-current={isActive(pathname,item.href) ? "page" : undefined}>
                  <AdminIcon name={item.icon}/>
                  {!!item.count && <b className="admin-rail-count">{item.count > 99 ? "99+" : item.count}</b>}
                </Link>
              ))}
            </Fragment>
          ))}
        </div>
      </nav>
      {staff && <div className="admin-staff">
        {rail && <button type="button" popoverTarget="admin-account-panel" className="admin-avatar"
          aria-label={fill(t.account, { name: staff.name, role: roleLabel })} data-sidebar-tip={account}>
          {initialsOf(staff.name)}<AdminIcon name="chevronRight" size={16}/>
        </button>}
        <div id="admin-account-panel" popover={rail ? "auto" : undefined} className="admin-account">
          <Link href="/admin/more" className="admin-staff-profile" aria-label={account}>
            <span className="admin-avatar">{initialsOf(staff.name)}</span>
            <span className="admin-staff-details"><strong>{staff.name}</strong><small>{roleLabel}</small></span>
          </Link>
          <form action={signOutAction}><SignOutButton label={t.signOut} showLabel={rail}/></form>
        </div>
      </div>}
      <SidebarTooltip key={locale} sidebar={sidebar} rail={rail}/>
    </aside>
    <div className="admin-main-column">
      <header className="admin-desktop-header"><nav aria-label={t.breadcrumb}><span>{t.workspace}</span><AdminIcon name="chevronRight" size={16}/><strong aria-current="page">{title}</strong></nav><Link href="/" className="admin-store-link"><AdminIcon name="viewStore" size={16}/>{t.viewStore}</Link></header>
      <header className="admin-mobile-header"><button className="admin-mobile-menu" type="button" aria-label={t.openNavigation} onClick={() => setMobileOpen(true)}><AdminIcon name="menu" size={24}/></button><strong>{title}</strong>{staff && <Link href="/admin/more" className="admin-avatar" aria-label={fill(t.mobileAccount, { initials: initialsOf(staff.name), name: staff.name, role: roleLabel })}>{initialsOf(staff.name)}</Link>}</header>
      <main id="admin-content" className="admin-content" aria-busy={navigation?.pending || undefined}><div ref={route} className="admin-route-content"><AdminRoleContext.Provider value={role}>{children}</AdminRoleContext.Provider></div></main>
    </div>
    {navigation?.pending && <AdminLoadingState overlay label={t.openingPage}/>}
    <nav className="admin-bottom-nav" aria-label={t.mobileNavigation}>
      <GlideIndicator active={pathname} selector='a[aria-current="page"]' />
      {mobile.map(item=><Link key={item.href} href={item.href} aria-label={item.accessibleLabel} aria-current={isActive(pathname,item.href)?"page":undefined}><span><AdminIcon name={item.icon}/>{item.href==="/admin/orders" && newOrders>0 && <b>{newOrders}</b>}</span>{item.href === "/admin" ? t.nav.home : item.label}</Link>)}</nav>
    {/* Preserve hidden links until Next finishes navigating, so closing the menu
        doesn't clear the shared loading state before the destination is ready. */}
    <Sheet open={mobileOpen} keepMounted title={t.sheetTitle} onClose={() => setMobileOpen(false)}><nav className="admin-sheet-navigation" aria-label={t.allPages}>{overview}<BranchedMenu sections={sections} pathname={pathname} onNavigate={() => setMobileOpen(false)}/></nav></Sheet>
  </div></AdminToastProvider>;
}
/** An error boundary can replace a previously focused page without changing its URL. */
export function AdminRecovery({ children }: { children: ReactNode }) {
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>("#admin-content .admin-recovery h1");
    if (heading && document.activeElement === document.body) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll:true });
    }
  }, []);
  return <Appear show className="admin-recovery">{children}</Appear>;
}

export function AdminPage({title,subtitle,back,action,children}: {title:string;subtitle?:string;back?:{href:string;label:string};action?:ReactNode;children:ReactNode}) {
  return <Appear show className="admin-page">{back && <Link href={back.href} className="admin-back"><AdminIcon name="arrowLeft" size={16}/>{back.label}</Link>}<div className="admin-page-header"><div><h1>{adminTitle(title)}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</Appear>;
}
