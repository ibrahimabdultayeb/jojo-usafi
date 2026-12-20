"use client";

import { AdminToastProvider } from "./motion/Toast";

import { getDictionary } from "@/lib/i18n";
import { adminTitle } from "@/lib/admin/page-title";
import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, createContext, useEffect, useLayoutEffect, useRef, useMemo, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Spinner } from "@/components/ui/Spinner";
import { can, ROLE_LABELS, type Role, type Capability } from "@/lib/admin/permissions";
import { signOutAction } from "@/app/(admin)/admin/sign-in/actions";
import { SidebarTooltip } from "./SidebarTooltip";
import { BranchedMenu, adminPathActive as isActive } from "./BranchedMenu";
import { GlideIndicator } from "./motion/GlideIndicator";
import { Appear } from "./motion/Appear";
import { Sheet } from "./ui";
import { NavigationFeedbackProvider, useNavigationFeedback } from "@/components/ui/NavigationFeedback";
import { AdminLoadingState } from "./AdminState";

interface NavItem { href: string; label: string; icon: IconName; capability?: Capability }
const OPERATIONS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "dashboard" },
  { href: "/admin/orders", label: "Orders", icon: "bag", capability: "orders.view" },
  { href: "/admin/order-issues", label: "Order Issues", icon: "message", capability: "orders.view" },
  { href: "/admin/products", label: "Products", icon: "package", capability: "products.view" },
  { href: "/admin/inventory", label: "Inventory", icon: "store", capability: "products.view" },
  { href: "/admin/customers", label: "Customers", icon: "users", capability: "customers.view" },
  { href: "/admin/more/analytics", label: "Reports", icon: "chart", capability: "analytics.view" },
];
const MANAGEMENT: NavItem[] = [
  { href: "/admin/more/delivery-zones", label: "Delivery Zones", icon: "mapPin", capability: "delivery.manage" },
  { href: "/admin/more/catalogue-sync", label: "Catalogue Sync", icon: "sync", capability: "catalogue.sync" },
  { href: "/admin/more/media", label: "Media Library", icon: "image", capability: "products.view" },
  { href: "/admin/more/staff", label: "Team & Permissions", icon: "shield", capability: "staff.manage" },
  { href: "/admin/more/settings", label: "Store Settings", icon: "settings", capability: "settings.socials" },
  { href: "/admin/more/activity", label: "Activity Log", icon: "clock", capability: "orders.view" },
  { href: "/admin/more/website", label: "Website", icon: "house", capability: "website.manage" },
];
const BARE_ROUTES = ["/admin/sign-in", "/admin/setup", "/admin/forgot-password", "/admin/set-password"];
export const AdminRoleContext = createContext<Role>("order_staff");
export interface ShellStaff { name: string; role: Role }
function initialsOf(name: string) { return name.trim().split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase(); }
const sidebarSw: Record<string, string> = {
  Overview: "Muhtasari", Operations: "Shughuli", Management: "Usimamizi",
  Orders: "Maagizo", "Order Issues": "Matatizo Ya Maagizo", Products: "Bidhaa",
  Inventory: "Hisa Za Bidhaa", Customers: "Wateja", Reports: "Ripoti",
  "Delivery Zones": "Maeneo Ya Usafirishaji", "Catalogue Sync": "Landanisha Katalogi",
  "Media Library": "Maktaba Ya Midia", "Team & Permissions": "Timu Na Ruhusa",
  "Store Settings": "Mipangilio Ya Duka", "Activity Log": "Kumbukumbu Za Shughuli", Website: "Tovuti",
  Owner: "Mmiliki", Manager: "Meneja", "Order staff": "Mhudumu Wa Maagizo",
};
function SignOutButton({ label, showLabel }: { label: string; showLabel: boolean }) {
  const { pending } = useFormStatus();
  return <button className="admin-signout" type="submit" aria-label={label} data-sidebar-tip={showLabel ? undefined : label} disabled={pending} aria-busy={pending}>{pending ? <Spinner /> : <Icon name="logout" />}{showLabel && label}</button>;
}
export function AdminShell({ children, staff, newOrders = 0, openIssues = 0, initialCollapsed = false }: { children: ReactNode; staff?: ShellStaff | null; newOrders?: number; openIssues?: number; initialCollapsed?: boolean }) {
  const pathname = usePathname();
  if (BARE_ROUTES.some(route => pathname === route || pathname.startsWith(`${route}/`))) return <>{children}</>;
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

  const role = staff?.role ?? "order_staff";
  const allowed = (items: NavItem[]) => items.filter(item => !item.capability || can(role, item.capability));
  const sections = useMemo(() => [
    {label:"Operations",items:OPERATIONS.filter(item => item.href !== "/admin")},
    {label:"Management",items:MANAGEMENT},
  ].map(section => ({...section,items:section.items.filter(item => !item.capability || can(role,item.capability)).map(item => ({...item,count:item.href === "/admin/orders" ? newOrders : item.href === "/admin/order-issues" ? openIssues : undefined}))})).filter(section => section.items.length), [role,newOrders,openIssues]);
  const mobile = [...allowed(OPERATIONS).filter(item => !["/admin/order-issues", "/admin/inventory", "/admin/more/analytics"].includes(item.href)), {href:"/admin/more",label:"More",icon:"menu" as const}];
  const sw = useSearchParams().get("lang") === "sw";
  const translated = (label: string) => sw ? sidebarSw[label] ?? label : label;
  const sidebarSections = sections.map(group => ({
    label: translated(group.label),
    items: group.items.map(item => ({ ...item, label: translated(item.label) })),
  }));
  const toggleLabel = collapsed
    ? (sw ? "Panua Menyu" : "Expand sidebar")
    : (sw ? "Kunja Menyu" : "Collapse sidebar");
  const account = staff ? staff.name + " · " + translated(ROLE_LABELS[staff.role]) : "";
  const sidebarHref = (href: string) => sw ? href + "?lang=sw" : href;
  const section = [...OPERATIONS, ...MANAGEMENT].filter(item => isActive(pathname, item.href)).at(-1);
  const title = pathname === "/admin/more/analytics/website-journey" ? getDictionary(sw ? "sw" : "en").journey.title
    : pathname === "/admin/products/cost-prices" ? adminTitle(getDictionary(sw ? "sw" : "en").adminCosts.bulk)
    : pathname.startsWith("/admin/products/") ? (sw ? "Hariri Bidhaa" : "Edit Product")
    : adminTitle(section?.label ?? "More");
  const toggleSidebar = () => {
    const next = !collapsed;
    setCollapsed(next);
    if (!next) setRail(false);
    try { localStorage.setItem("jojo.admin.sidebar.collapsed", String(next)); } catch { /* Keep the in-memory preference. */ }
    document.cookie = `jojo_admin_sidebar_collapsed=${next}; Path=/admin; SameSite=Lax; Max-Age=31536000`;
  };
  const overview = <Link href="/admin" className="admin-nav-overview" aria-current={pathname === "/admin" ? "page" : undefined} onClick={() => setMobileOpen(false)}><Icon name="dashboard"/><span>Overview</span></Link>;
  return <AdminToastProvider locale={sw ? "sw" : "en"}><div className="admin-workspace" data-sidebar-collapsed={rail} data-folding={collapsed && !rail} data-sidebar-ready={sidebarReady}>
    <a className="admin-skip" href="#admin-content">Skip to content</a>
    <aside ref={sidebar} className="admin-sidebar" aria-label={sw ? "Menyu Ya Kazi" : "Workspace sidebar"} lang={sw ? "sw" : "en"}>
      <div className="admin-sidebar-top">
        <button type="button" className="admin-sidebar-toggle" onClick={toggleSidebar} aria-expanded={!collapsed} aria-controls="admin-sidebar-navigation" aria-label={toggleLabel} data-sidebar-tip={toggleLabel}><Icon name={collapsed ? "panelExpand" : "panelCollapse"}/></button>
        <Link href={sidebarHref("/admin")} className="admin-brand" aria-label="Jojo Usafi Staff workspace"><Image src="/showroom/jojo-usafi.webp" alt="" width={40} height={40}/><span><strong>JOJO <b>USAFI</b></strong>{" "}<small>{sw ? "ENEO LA WAFANYAKAZI" : "STAFF WORKSPACE"}</small></span></Link>
      </div>
      <nav id="admin-sidebar-navigation" aria-label={sw ? "Urambazaji Wa Usimamizi" : "Admin navigation"} className="admin-sidebar-nav">
        <div className="admin-expanded-navigation">
          <Link href={sidebarHref("/admin")} className="admin-nav-overview" aria-current={pathname === "/admin" ? "page" : undefined}>
            <Icon name="dashboard"/><span>{translated("Overview")}</span>
          </Link>
          <BranchedMenu sections={sidebarSections} pathname={pathname} compact sw={sw}/>
        </div>
        <div className="admin-rail-navigation">
          <GlideIndicator active={pathname} selector='a[aria-current="page"]' />
          <Link href={sidebarHref("/admin")} className="admin-rail-link" aria-current={pathname === "/admin" ? "page" : undefined}
            aria-label={translated("Overview")} data-sidebar-tip={translated("Overview")}><Icon name="dashboard"/></Link>
          {sidebarSections.map(group => (
            <Fragment key={group.label}>
              <span className="admin-rail-divider" aria-hidden />
              {group.items.map(item => (
                <Link key={item.href} href={sidebarHref(item.href)} className="admin-rail-link"
                  aria-label={item.count ? item.label + " (" + item.count + ")" : item.label}
                  data-sidebar-tip={item.label} aria-current={isActive(pathname,item.href) ? "page" : undefined}>
                  <Icon name={item.icon}/>
                  {!!item.count && <b className="admin-rail-count">{item.count > 99 ? "99+" : item.count}</b>}
                </Link>
              ))}
            </Fragment>
          ))}
        </div>
      </nav>
      {staff && <div className="admin-staff">
        {rail && <button type="button" popoverTarget="admin-account-panel" className="admin-avatar"
          aria-label={account + (sw ? ", Akaunti" : ", Account")} data-sidebar-tip={account}>
          {initialsOf(staff.name)}<Icon name="chevronRight"/>
        </button>}
        <div id="admin-account-panel" popover={rail ? "auto" : undefined} className="admin-account">
          <Link href={sidebarHref("/admin/more")} className="admin-staff-profile" aria-label={account}>
            <span className="admin-avatar">{initialsOf(staff.name)}</span>
            <span className="admin-staff-details"><strong>{staff.name}</strong><small>{translated(ROLE_LABELS[staff.role])}</small></span>
          </Link>
          <form action={signOutAction}><SignOutButton label={sw ? "Ondoka" : "Sign out"} showLabel={rail}/></form>
        </div>
      </div>}
      <SidebarTooltip sidebar={sidebar} rail={rail}/>
    </aside>
    <div className="admin-main-column">
      <header className="admin-desktop-header"><nav aria-label="Breadcrumb"><span>Workspace</span><Icon name="chevronRight"/><strong aria-current="page">{title}</strong></nav><Link href="/" className="admin-store-link"><Icon name="store"/>View store</Link></header>
      <header className="admin-mobile-header"><button className="admin-mobile-menu" type="button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Icon name="menu"/></button><strong>{title}</strong>{staff && <Link href="/admin/more" className="admin-avatar" aria-label={`${initialsOf(staff.name)} ${staff.name} ${ROLE_LABELS[staff.role]} account`}>{initialsOf(staff.name)}</Link>}</header>
      <main id="admin-content" className="admin-content" aria-busy={navigation?.pending || undefined}><div ref={route} className="admin-route-content"><AdminRoleContext.Provider value={role}>{children}</AdminRoleContext.Provider></div></main>
    </div>
    {navigation?.pending && <AdminLoadingState overlay label="Opening page"/>}
    <nav className="admin-bottom-nav" aria-label="Mobile admin navigation">
      <GlideIndicator active={pathname} selector='a[aria-current="page"]' />
      {mobile.map(item=><Link key={item.href} href={item.href} aria-current={isActive(pathname,item.href)?"page":undefined}><span><Icon name={item.icon}/>{item.href==="/admin/orders" && newOrders>0 && <b>{newOrders}</b>}</span>{item.label==="Overview"?"Home":item.label}</Link>)}</nav>
    {/* Preserve hidden links until Next finishes navigating, so closing the menu
        doesn't clear the shared loading state before the destination is ready. */}
    <Sheet open={mobileOpen} keepMounted title="Navigation" onClose={() => setMobileOpen(false)}><nav className="admin-sheet-navigation" aria-label="All admin pages">{overview}<BranchedMenu sections={sections} pathname={pathname} onNavigate={() => setMobileOpen(false)}/></nav></Sheet>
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
  return <Appear show className="admin-page">{back && <Link href={back.href} className="admin-back"><Icon name="arrowLeft"/>{back.label}</Link>}<div className="admin-page-header"><div><h1>{adminTitle(title)}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</Appear>;
}
