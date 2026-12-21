import Link from "@/components/ui/LoadingLink";
import { getIssues } from "@/lib/admin/issues";
import { whenExactly } from "@/lib/admin/format";
import { adminLocale } from "@/lib/admin/locale";
import { getDictionary } from "@/lib/i18n";
import { Badge, Card } from "../ui";
import { IssueList, ResolveIssue } from "./ResolveIssue";

export async function OrderIssues({ orderId }: { orderId?: string }) {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const t = dict.admin.issues;
  // The issue kinds share the toolbar's filter labels, so the filter and the card agree.
  const labels = dict.adminToolbar;
  const { data, error } = await getIssues(orderId);
  if (!data) return <p role="alert">{error}</p>;
  if (!data.length && orderId) return null;
  const rows = data.map(issue => <Card key={issue.id} className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        {!orderId && <Link className="inline-flex min-h-11 items-center font-semibold underline" href={"/admin/orders/" + issue.order_id}>
          {issue.orders?.order_number ?? dict.admin.common.viewOrder}
        </Link>}
        <strong>{labels[issue.kind]}</strong>
        <Badge tone={issue.status === "open" ? "warn" : "good"}>{issue.status === "open" ? t.open : t.resolved}</Badge>
        <time className="text-sm text-slate-500" dateTime={issue.created_at}>{whenExactly(issue.created_at, locale)}</time>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{issue.message}</p>
      {issue.status === "open" && <ResolveIssue id={issue.id}/>}
    </Card>);
  if (orderId) return <section aria-label={t.title} className="mb-5 grid min-w-0 grid-cols-1 gap-3">
    <h2 className="font-display text-lg font-bold">{t.title}</h2>
    {rows}
  </section>;
  return <IssueList empty={<Card className="p-5">{t.none}</Card>} entries={data.map((issue, index) => ({
    id:issue.id, group:issue.kind, at:issue.created_at, row:rows[index],
    text:[issue.orders?.order_number, labels[issue.kind], issue.message].join(" "),
  }))}/>;
}
