import { CardCover, Figure } from "@/components/admin/overview/Figures";
import NextLink from "next/link";
import { journeyPath } from "@/lib/admin/journey";
import { PROGRESS_PATH } from "@/components/admin/progress/scorecard-model";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { fill } from "@/lib/i18n";
import { Badge, Card, SectionTitle } from "@/components/admin/ui";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";

import { can } from "@/lib/admin/permissions";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";
import { getMediaReport, getReports } from "@/lib/admin/reports";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.reports.title };
}

/** Reads orders and stock as the caller. Never prerendered. */
export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const staff = await currentStaff();
  const role = staff?.role ?? "order_staff";
  const dict = await adminCopy();
  const r = dict.admin.reports;
  const back = { href: "/admin/more", label: dict.admin.common.more };

  // The matrix decides; the database decides again on every query behind this.
  if (!can(role, "analytics.view")) {
    return (
      <AdminPage title={r.title} back={back}>
        <Card className="p-4">
          <p className="text-sm font-semibold text-slate-900">{r.notYoursTitle}</p>
          <p className="mt-1 text-sm font-normal text-slate-500">
            {r.notYoursBody}
          </p>
        </Card>
      </AdminPage>
    );
  }

  const [reports, media] = await Promise.all([getReports(), getMediaReport()]);
  const { today, week, month, ninetyDays, endings, payment } = reports;
  const { journey: t, adminOverview: copy } = dict;
  const periods = [
    [copy.ranges.today, today], [copy.ranges["7d"], week], [copy.ranges["30d"], month],
    [r.ninety, ninetyDays],
  ] as const;

  return (
    <AdminPage
      title={r.title}
      action={<span className="flex flex-wrap items-center gap-x-6">
        <NextLink className="admin-back" href="/admin/more/analytics/regular-customers">{dict.adminRhythm.title} <AdminIcon name="arrowRight" size={16}/></NextLink>
        <NextLink className="admin-back" href="/admin/more/analytics/reorder">{dict.admin.more.items.reorder.label} <AdminIcon name="arrowRight" size={16}/></NextLink>
        <NextLink className="admin-back" href={PROGRESS_PATH}>{dict.adminProgress.page.title} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></NextLink>
        <NextLink className="admin-back" href={journeyPath}>{t.title} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></NextLink>
      </span>}
      subtitle={r.subtitle}
      back={back}
    >
      <details className="mb-4 text-sm text-[var(--admin-secondary)]">
        <summary className="min-h-11 cursor-pointer py-3 font-medium text-[var(--admin-blue)]">{t.definitions}</summary>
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
                  <dt className="text-sm font-medium text-[var(--admin-secondary)]">
                    {metric}<span className="block text-xs font-normal text-[var(--admin-muted)]">{basis}</span>
                  </dt>
                  <dd className="shrink-0 text-right text-base font-semibold tabular-nums text-[var(--admin-ink)]">{value}</dd>
                </div>
              ))}
            </dl>
          </Card> : <p role="status">{copy.error} <a className="underline" href="?">{copy.retry}</a></p>}
        </section>
      ))}
      <SectionTitle>{r.statusTitle}</SectionTitle>
      <Card className="mb-5">
        <AnimatedList as="ul" className="divide-y divide-slate-100">
          <Row label={r.completed} value={endings.completed} tone="good" />
          <Row label={r.open} value={endings.open} tone="neutral" />
          <Row label={r.cancelled} value={endings.cancelled} tone="warn" />
          <Row label={r.failed} value={endings.deliveryFailed} tone="bad" />
        </AnimatedList>
      </Card>

      <SectionTitle>{r.paymentTitle}</SectionTitle>
      <Card className="mb-5">
        <AnimatedList as="ul" className="divide-y divide-slate-100">
          <Row label={r.cash} value={payment.cash} tone="neutral" />
          <Row label={r.digital} value={payment.digital} tone="neutral" />
          {payment.unrecorded > 0 && (
            <Row label={r.unrecorded} value={payment.unrecorded} tone="bad" />
          )}
        </AnimatedList>
      </Card>

      <SectionTitle>{r.itemsTitle}</SectionTitle>
      <Card className="mb-5">
        {reports.topProducts.length === 0 ? (
          <p className="p-4 text-sm font-normal text-slate-500">
            {r.nothingSold}
          </p>
        ) : (
          <AnimatedList as="ul" className="divide-y divide-slate-100">
            {reports.topProducts.map((product) => (
              <li key={product.sku} className="flex items-center gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-sm font-medium text-brand-800 tabular-nums">
                  <Figure kind="plain" value={product.quantity}/>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block [overflow-wrap:anywhere] text-sm font-semibold text-slate-900">{product.name}</span>
                  <span className="block text-xs font-normal text-slate-500">{product.sku}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
                  <Figure kind="money" value={product.salesTzs}/>
                </span>
              </li>
            ))}
          </AnimatedList>
        )}
      </Card>

      <SectionTitle>{r.runningOut}</SectionTitle>
      <Card className="mb-5">
        {reports.outOfStock.length === 0 && reports.lowStock.length === 0 ? (
          <p className="p-4 text-sm font-normal text-slate-500">
            {r.allStocked}
          </p>
        ) : (
          <AnimatedList as="ul" className="divide-y divide-slate-100">
            {reports.outOfStock.map((row) => (
              <li key={row.sku} className="flex items-center justify-between gap-3 p-4">
                <span className="min-w-0">
                  <span className="block [overflow-wrap:anywhere] text-sm font-medium text-slate-900">{row.name}</span>
                  <span className="block text-xs font-normal text-slate-500">{row.sku}</span>
                </span>
                <Badge tone="bad">{dict.adminProduct.outOfStock}</Badge>
              </li>
            ))}
            {reports.lowStock.map((row) => (
              <li key={row.sku} className="flex items-center justify-between gap-3 p-4">
                <span className="min-w-0">
                  <span className="block [overflow-wrap:anywhere] text-sm font-medium text-slate-900">{row.name}</span>
                  <span className="block text-xs font-normal text-slate-500">{row.sku}</span>
                </span>
                <Badge tone="warn"><span><Figure kind="plain" value={row.available}/> {r.left}</span></Badge>
              </li>
            ))}
          </AnimatedList>
        )}
      </Card>

      <SectionTitle>{r.photography}</SectionTitle>
      <Card className="mb-5">
        {media.missingPhotoCount === 0 ? (
          <p className="p-4 text-sm font-normal text-slate-500">
            {r.allPhotos}
          </p>
        ) : (
          <>
            <div className="border-b border-slate-100 p-4">
              <p className="text-sm font-medium text-slate-900">
                {fill(media.missingPhotoCount === 1 ? r.missingOne : r.missingMany, { count: media.missingPhotoCount })}
              </p>
              <p className="mt-1 text-sm font-normal text-slate-500">
                {r.missingBody}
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
                      <span className="block [overflow-wrap:anywhere] text-sm font-medium text-slate-900">{row.name}</span>
                      <span className="block text-xs font-normal text-slate-500">
                        {row.sku} · {r.lifecycle[row.lifecycle as keyof typeof r.lifecycle] ?? row.lifecycle}
                      </span>
                    </span>
                    <AdminIcon name="chevronRight" className="shrink-0 text-slate-300" size={16} />
                  </Link>
                </li>
              ))}
            </AnimatedList>
            {media.missingPhotoCount > 12 && (
              <p className="border-t border-slate-100 p-4 text-xs font-normal text-slate-500">
                {fill(r.andMore, { count: media.missingPhotoCount - 12 })}
              </p>
            )}
          </>
        )}
      </Card>

      {media.orphans.length > 0 && (
        <>
          <SectionTitle>{r.orphansTitle}</SectionTitle>
          <Card className="mb-5">
            <p className="border-b border-slate-100 p-4 text-sm font-normal text-slate-500">
              {r.orphansBody}
            </p>
            <AnimatedList as="ul" className="divide-y divide-slate-100">
              {media.orphans.slice(0, 10).map((row) => (
                <li key={row.path} className="p-4">
                  <p className="[overflow-wrap:anywhere] text-sm font-medium text-slate-900">{row.filename ?? row.path}</p>
                  <p className="[overflow-wrap:anywhere] text-xs font-normal text-slate-500">{row.path}</p>
                </li>
              ))}
            </AnimatedList>
          </Card>
        </>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-normal text-slate-600">
        <AdminIcon name="security" className="mt-0.5 shrink-0 text-slate-400" size={16} />
        {r.privacy}
      </p>
    </AdminPage>
  );
}

function Row({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <li className="flex items-center justify-between gap-3 p-4">
      <span className="text-sm font-medium text-slate-600">{label}</span>
      <Badge tone={tone}><Figure kind="plain" value={value}/></Badge>
    </li>
  );
}
