import { adminTitle } from "@/lib/admin/page-title";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminShell";
import { Badge, Card, SectionTitle, StatTile } from "@/components/admin/ui";
import { formatTsh, whenExactly, whenWords } from "@/lib/admin/format";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { orderTotals, STAGE_TONE } from "@/lib/admin/model";
import { DemoChip } from "@/components/admin/DemoChip";
import { getAdminCustomer } from "@/lib/admin/orders";
import { adminLocale } from "@/lib/admin/locale";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await getAdminCustomer(id);
  return { title: found ? adminTitle(found.customer.name) : getDictionary(await adminLocale()).admin.customers.customer };
}

export default async function AdminCustomerPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ list?: string | string[]; origin?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [found, locale] = await Promise.all([getAdminCustomer(id), adminLocale()]);
  if (!found) notFound();
  const dict = getDictionary(locale);
  const t = dict.admin.customers;
  // Back returns to the list page the record was opened from: one of two fixed paths
  // plus that list's own address (page, size, view, search, filters).
  const regular = query.origin === "regular";
  const listQuery = typeof query.list === "string" ? new URLSearchParams(query.list).toString() : "";
  const backPath = regular ? "/admin/more/analytics/regular-customers" : "/admin/customers";
  const back = { href: listQuery ? backPath + "?" + listQuery : backPath, label: regular ? dict.adminRhythm.title : t.all };

  const { customer, orders } = found;
  const digits = customer.phone.replace(/[^0-9]/g, "");
  const waHref = "https://wa.me/" + digits;
  const telHref = "tel:" + customer.phone.replace(/\s/g, "");

  /*
    There is no address book: an address belongs to the order it was delivered
    to, not to the person. So the places this customer has been delivered to are
    read back off their real orders, newest first, without inventing a record
    that the shop never kept.
  */
  const addresses = Array.from(
    new Map(
      orders.map((order) => [
        `${order.delivery.zone}|${order.delivery.address}`,
        { zone: order.delivery.zone, line: order.delivery.address },
      ]),
    ).values(),
  );

  return (
    <AdminPage
      title={customer.name}
      action={customer.isDemo && <DemoChip/>}
      subtitle={customer.phone}
      back={back}
    >
      <div className="mb-5 grid gap-2 sm:grid-cols-2">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          <WhatsAppIcon className="h-5 w-5" />
          {t.whatsapp}
        </a>
        <a
          href={telHref}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50"
        >
          <AdminIcon name="phone" size={16} />
          {dict.admin.order.call}
        </a>
      </div>

      <div className={`mb-5 grid grid-cols-2 gap-2.5 ${customer.spendTzs !== undefined ? "sm:grid-cols-3" : ""}`}>
        <StatTile label={dict.admin.orders.title} value={String(customer.orders)} />
        {customer.spendTzs !== undefined && <StatTile label={t.totalSpent} value={formatTsh(customer.spendTzs)} />}
        <StatTile label={t.lastOrder} value={whenWords(customer.lastOrder, locale)} />
      </div>

      <SectionTitle>{t.contact}</SectionTitle>
      <Card className="mb-5 p-4">
        <dl className="grid gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="font-medium text-slate-500">{dict.admin.order.phone}</dt>
            <dd className="text-right font-semibold text-slate-900 tabular-nums">{customer.phone}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="font-medium text-slate-500">{t.email}</dt>
            <dd className="text-right font-medium text-slate-900">{customer.email ?? t.notGiven}</dd>
          </div>
        </dl>
        <AnimatedList as="ul" className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          {addresses.length === 0 ? (
            <li className="text-sm font-normal text-slate-500">{t.noAddress}</li>
          ) : (
            addresses.map((address) => (
              <li key={address.zone + address.line} className="flex gap-2.5 text-sm">
                <AdminIcon name="address" className="mt-0.5 shrink-0 text-brand-600" size={16} />
                <span>
                  <span className="block font-medium text-slate-900">{address.zone}</span>
                  <span className="block font-normal text-slate-500">{address.line}</span>
                </span>
              </li>
            ))
          )}
        </AnimatedList>
      </Card>

      <SectionTitle>{t.history}</SectionTitle>
      <Card className="divide-y divide-slate-100">
        {orders.length === 0 ? (
          <p className="p-4 text-sm font-normal text-slate-500">{t.noOrders}</p>
        ) : (
          orders.map((order) => {
            const totals = orderTotals(order);
            return (
              <Link
                key={order.id}
                href={"/admin/orders/" + order.id}
                className="flex items-center gap-3 p-3.5 transition-colors hover:bg-slate-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">{order.number}</span>
                    {order.channel === "demo" && <DemoChip/>}
                    <Badge tone={STAGE_TONE[order.stage]}>{dict.admin.stages[order.stage]}</Badge>
                  </span>
                  <span className="mt-0.5 block text-xs font-normal text-slate-500">
                    {whenExactly(order.placed, locale)}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTsh(totals.total)}
                </span>
                <AdminIcon name="chevronRight" className="shrink-0 text-slate-300" size={16} />
              </Link>
            );
          })
        )}
      </Card>
    </AdminPage>
  );
}
