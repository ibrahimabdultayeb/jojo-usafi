import { AdminPage } from "@/components/admin/AdminShell";
import { AdminState } from "@/components/admin/AdminState";
import { RegularCustomers } from "@/components/admin/regular-customers/RegularCustomers";
import { getCustomerRhythm } from "@/lib/admin/customer-rhythm";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { getDictionary } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await adminCopy()).adminRhythm.title };
}

type Props = { searchParams: Promise<{ view?: string; page?: string }> };

export default async function RegularCustomersPage({ searchParams }: Props) {
  const [result, locale, params] = await Promise.all([getCustomerRhythm(), adminLocale(), searchParams]);
  const dict = getDictionary(locale);
  const reports = dict.admin.reports;
  const t = dict.adminRhythm;
  if (result.state === "forbidden") {
    return <AdminPage title={t.title} back={{ href: "/admin/more", label: dict.admin.common.more }}>
      <AdminState icon="lock" title={reports.notYoursTitle} body={reports.notYoursBody}/>
    </AdminPage>;
  }

  return <AdminPage title={t.title} back={{ href: "/admin/more/analytics", label: reports.title }}>
    {result.state === "ready"
      ? <RegularCustomers data={result.report} locale={locale} all={params.view === "all"} page={Number(params.page)}/>
      : <AdminState icon="error" tone="error" title={dict.adminOverview.error} body={t.unavailable}
          action={<a className="admin-link-button" href="">{dict.adminOverview.retry}</a>}/>}
  </AdminPage>;
}
