import { RecordList } from "@/components/admin/toolbar/RecordList";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/admin/ui";
import { formatTsh, whenWords } from "@/lib/admin/format";
import { Icon } from "@/components/ui/Icon";
import { DemoChip } from "@/components/admin/DemoChip";
import { getAdminCustomers } from "@/lib/admin/orders";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage() {
  // Real customers, read through the caller's own session: Row Level Security
  // decides that staff see them and nobody else does.
  const customers = await getAdminCustomers();

  return (
    <AdminPage title="Customers" subtitle="Everyone who has ordered. Tap to see their history.">
      {customers.length === 0 ? (
        <EmptyState
          icon="message"
          title="No customers yet"
          body="A customer appears here the moment they place their first order."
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
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-black text-white">
                {customer.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-semibold text-slate-900">{customer.name} {customer.isDemo && <DemoChip/>}</span>
                <span className="block break-words text-[13px] font-medium text-slate-500 tabular-nums">
                  {customer.phone}
                </span>
                <span className="mt-1 block text-[13px] font-medium text-slate-500">
                  {customer.orders} {customer.orders === 1 ? "order" : "orders"} · last{" "}
                  {whenWords(customer.lastOrder).toLowerCase()}
                </span>
              </span>
              {customer.spendTzs !== undefined && <span className="admin-customer-spend shrink-0 text-right">
                <span className="block text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTsh(customer.spendTzs)}
                </span>
                <span className="block text-[13px] font-medium text-slate-400">spent</span>
              </span>}
              <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-slate-300" />
            </Link>
          ),
        }))}/>
      )}
    </AdminPage>
  );
}
