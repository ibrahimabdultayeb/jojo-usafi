import { RecordList } from "@/components/admin/toolbar/RecordList";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/admin/ui";
import { formatTsh, whenWords } from "@/lib/admin/format";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { DemoChip } from "@/components/admin/DemoChip";
import { getAdminCustomers } from "@/lib/admin/orders";
import { adminLocale } from "@/lib/admin/locale";
import { fill, getDictionary } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: getDictionary(await adminLocale()).admin.customers.title };
}

export default async function AdminCustomersPage() {
  // Real customers, read through the caller's own session: Row Level Security
  // decides that staff see them and nobody else does.
  const [customers, locale] = await Promise.all([getAdminCustomers(), adminLocale()]);
  const t = getDictionary(locale).admin.customers;

  return (
    <AdminPage title={t.title} subtitle={t.subtitle}>
      {customers.length === 0 ? (
        <EmptyState
          icon="customers"
          title={t.emptyTitle}
          body={t.emptyBody}
        />
      ) : (
        <RecordList mode="customer" entries={customers.map(customer => ({
          id: customer.id, text: customer.name + " " + customer.phone,
          at: customer.lastOrder, orders: customer.orders,
          group: customer.orders > 1 ? "repeat" : customer.orders === 1 ? "first" : "none",
          row: (
            <Link
              key={customer.id}
              href={"/admin/customers/" + customer.id}
              className="admin-customer-row transition-colors hover:bg-slate-50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-medium text-white">
                {customer.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium text-slate-900">{customer.name} {customer.isDemo && <DemoChip/>}</span>
                <span className="block break-words text-[13px] font-semibold text-slate-500 tabular-nums">
                  {customer.phone}
                </span>
                <span className="mt-1 block text-[13px] font-normal text-slate-500">
                  {fill(customer.orders === 1 ? t.orderOne : t.orderMany, { count: customer.orders })} · {t.last}{" "}
                  {whenWords(customer.lastOrder, locale).toLowerCase()}
                </span>
              </span>
              {customer.spendTzs !== undefined && <span className="admin-customer-spend shrink-0 text-right">
                <span className="block text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTsh(customer.spendTzs)}
                </span>
                <span className="block text-[13px] font-medium text-slate-400">{t.spent}</span>
              </span>}
              <AdminIcon name="chevronRight" className="shrink-0 text-slate-300" size={16} />
            </Link>
          ),
        }))}/>
      )}
    </AdminPage>
  );
}
