import { CardCover, Figure } from "@/components/admin/overview/Figures";
import NextLink from "next/link";
import { journeyPath } from "@/lib/admin/journey";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { getDictionary } from "@/lib/i18n";
import { Badge, Card, SectionTitle } from "@/components/admin/ui";
import { Icon } from "@/components/ui/Icon";

import { can } from "@/lib/admin/permissions";
import { currentStaff } from "@/lib/admin/authorize";
import { getMediaReport, getReports } from "@/lib/admin/reports";

export const metadata = { title: "Reports" };

/** Reads orders and stock as the caller. Never prerendered. */
export const dynamic = "force-dynamic";

export default async function AdminReportsPage({ searchParams }: {
  searchParams: Promise<{lang?: string}>;
}) {
  const staff = await currentStaff();
  const role = staff?.role ?? "order_staff";

  // The matrix decides; the database decides again on every query behind this.
  if (!can(role, "analytics.view")) {
    return (
      <AdminPage title="Reports" back={{ href: "/admin/more", label: "More" }}>
        <Card className="p-4">
          <p className="text-sm font-bold text-slate-900">Reports are not part of your work</p>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Sales figures are for the Owner and Managers. Your screens are Orders and Customers.
          </p>
        </Card>
      </AdminPage>
    );
  }

  const [reports, media] = await Promise.all([getReports(), getMediaReport()]);
  const { today, week, month, ninetyDays, endings, payment } = reports;
  const sw = (await searchParams).lang === "sw";
  const { journey: t, adminOverview: copy } = getDictionary(sw ? "sw" : "en");
  const periods = [
    [copy.ranges.today, today], [copy.ranges["7d"], week], [copy.ranges["30d"], month],
    [sw ? "Siku 90" : "90 days", ninetyDays],
  ] as const;

  return (
    <AdminPage
      title="Reports"
      action={<NextLink className="admin-back" href={journeyPath + (sw ? "?lang=sw" : "")}>{t.title} →</NextLink>}
      subtitle={sw ? "Vipindi vinajumuisha leo · Afrika Mashariki (UTC+3)" : "Rolling periods include today · Dar es Salaam (UTC+3)"}
      back={{ href: "/admin/more", label: "More" }}
    >
      <details className="mb-4 text-sm text-[var(--admin-secondary)]">
        <summary className="cursor-pointer font-bold text-[var(--admin-blue)]">{t.definitions}</summary>
        <p className="mt-2 max-w-prose">{t.salesDef}</p>
      </details>
      {periods.map(([label, period]) => (
        <section key={label} className="mb-5">
          <SectionTitle>{label}</SectionTitle>
          {period ? <Card className="relative p-4">
            <CardCover/>
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {([
                [copy.revenue, t.paymentBasis, <Figure key="revenueTzs" kind="money" value={period.revenueTzs}/>],
                [t.sales, t.completionBasis, <Figure key="productSalesTzs" kind="money" value={period.productSalesTzs}/>],
                [t.placement, t.placementBasis, <Figure key="orders" kind="plain" value={period.orders}/>],
                [t.completed, t.completionBasis, <Figure key="completed" kind="plain" value={period.completed}/>],
                [t.average, t.completionBasis, period.averageTzs == null ? "—" : <Figure key="averageTzs" kind="money" value={period.averageTzs}/>],
              ] as const).map(([metric, basis, value]) => (
                <div key={metric} className="flex items-center justify-between gap-2 sm:flex-col sm:items-start">
                  <dt className="text-sm font-semibold text-[var(--admin-secondary)]">
                    {metric}<span className="block text-xs font-normal text-[var(--admin-muted)]">{basis}</span>
                  </dt>
                  <dd className="shrink-0 font-display text-base font-bold tabular-nums text-[var(--admin-ink)]">{value}</dd>
                </div>
              ))}
            </dl>
          </Card> : <p role="status">{copy.error} <a className="underline" href={sw ? "?lang=sw" : "?"}>{copy.retry}</a></p>}
        </section>
      ))}
      <SectionTitle>Order status · All time</SectionTitle>
      <Card className="mb-5 divide-y divide-slate-100">
        <Row label="Completed" value={endings.completed} tone="good" />
        <Row label="Still being worked on" value={endings.open} tone="neutral" />
        <Row label="Cancelled" value={endings.cancelled} tone="warn" />
        <Row label="Delivery failed" value={endings.deliveryFailed} tone="bad" />
      </Card>

      <SectionTitle>Payment methods · Completed orders, all time</SectionTitle>
      <Card className="mb-5 divide-y divide-slate-100">
        <Row label="Cash on delivery" value={payment.cash} tone="neutral" />
        <Row label="Paid digitally" value={payment.digital} tone="neutral" />
        {payment.unrecorded > 0 && (
          <Row label="Completed with no payment recorded" value={payment.unrecorded} tone="bad" />
        )}
      </Card>

      <SectionTitle>Completed items · All time, before discounts</SectionTitle>
      <Card className="mb-5">
        {reports.topProducts.length === 0 ? (
          <p className="p-4 text-sm font-medium text-slate-500">
            Nothing has been sold yet, so there is nothing to rank.
          </p>
        ) : (
          <AnimatedList as="ul" className="divide-y divide-slate-100">
            {reports.topProducts.map((product) => (
              <li key={product.sku} className="flex items-center gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-sm font-black text-brand-800 tabular-nums">
                  <Figure kind="plain" value={product.quantity}/>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900">{product.name}</span>
                  <span className="block text-xs font-medium text-slate-500">{product.sku}</span>
                </span>
                <span className="shrink-0 text-sm font-black text-slate-900 tabular-nums">
                  <Figure kind="money" value={product.salesTzs}/>
                </span>
              </li>
            ))}
          </AnimatedList>
        )}
      </Card>

      <SectionTitle>Running out</SectionTitle>
      <Card className="mb-5">
        {reports.outOfStock.length === 0 && reports.lowStock.length === 0 ? (
          <p className="p-4 text-sm font-medium text-slate-500">
            Nothing on the website is low or out of stock.
          </p>
        ) : (
          <AnimatedList as="ul" className="divide-y divide-slate-100">
            {reports.outOfStock.map((row) => (
              <li key={row.sku} className="flex items-center justify-between gap-3 p-4">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-900">{row.name}</span>
                  <span className="block text-xs font-medium text-slate-500">{row.sku}</span>
                </span>
                <Badge tone="bad">Out of stock</Badge>
              </li>
            ))}
            {reports.lowStock.map((row) => (
              <li key={row.sku} className="flex items-center justify-between gap-3 p-4">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-900">{row.name}</span>
                  <span className="block text-xs font-medium text-slate-500">{row.sku}</span>
                </span>
                <Badge tone="warn"><span><Figure kind="plain" value={row.available}/> left</span></Badge>
              </li>
            ))}
          </AnimatedList>
        )}
      </Card>

      <SectionTitle>Photography</SectionTitle>
      <Card className="mb-5">
        {media.missingPhotoCount === 0 ? (
          <p className="p-4 text-sm font-medium text-slate-500">
            Every product has a photograph.
          </p>
        ) : (
          <>
            <div className="border-b border-slate-100 p-4">
              <p className="text-sm font-bold text-slate-900">
                {media.missingPhotoCount} product{media.missingPhotoCount === 1 ? "" : "s"} have no
                photograph
              </p>
              <p className="mt-1 text-sm font-medium text-slate-500">
                None of them can go on the website until they do, whatever else is set. This is the
                largest piece of catalogue work left.
              </p>
            </div>
            <AnimatedList as="ul" className="divide-y divide-slate-100">
              {media.missingPhoto.slice(0, 12).map((row) => (
                <li key={row.sku}>
                  <Link
                    href={`/admin/products/${row.sku}`}
                    className="flex min-h-14 items-center gap-3 p-4 transition-colors hover:bg-slate-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-slate-900">{row.name}</span>
                      <span className="block text-xs font-medium text-slate-500">
                        {row.sku} · {row.lifecycle}
                      </span>
                    </span>
                    <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-slate-300" />
                  </Link>
                </li>
              ))}
            </AnimatedList>
            {media.missingPhotoCount > 12 && (
              <p className="border-t border-slate-100 p-4 text-xs font-medium text-slate-500">
                and {media.missingPhotoCount - 12} more.
              </p>
            )}
          </>
        )}
      </Card>

      {media.orphans.length > 0 && (
        <>
          <SectionTitle>Pictures with no product</SectionTitle>
          <Card className="mb-5">
            <p className="border-b border-slate-100 p-4 text-sm font-medium text-slate-500">
              These are in storage but no product points at them. Nothing is attached
              automatically — matching a file to a product by its name would be a guess, and a
              guess puts the wrong photograph on a product.
            </p>
            <AnimatedList as="ul" className="divide-y divide-slate-100">
              {media.orphans.slice(0, 10).map((row) => (
                <li key={row.path} className="p-4">
                  <p className="truncate text-sm font-bold text-slate-900">{row.filename ?? row.path}</p>
                  <p className="truncate text-xs font-medium text-slate-500">{row.path}</p>
                </li>
              ))}
            </AnimatedList>
          </Card>
        </>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-medium text-slate-600">
        <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        Every figure is counted from the shop&rsquo;s own orders. No customer names, phone numbers
        or addresses appear on this screen.
      </p>
    </AdminPage>
  );
}

function Row({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="flex items-center justify-between gap-3 p-4">
      <span className="text-sm font-semibold text-slate-600">{label}</span>
      <Badge tone={tone}><Figure kind="plain" value={value}/></Badge>
    </div>
  );
}
