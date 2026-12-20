import { RecordList } from "../toolbar/RecordList";
import Link from "@/components/ui/LoadingLink";
import { getIssues } from "@/lib/admin/issues";
import { whenExactly } from "@/lib/admin/format";
import { Badge, Card } from "../ui";
import { ResolveIssue } from "./ResolveIssue";

const labels = { damaged: "Damaged item", wrong_item: "Wrong item", missing_item: "Missing item", other: "Other" };

export async function OrderIssues({ orderId }: { orderId?: string }) {
  const { data, error } = await getIssues(orderId);
  if (!data) return <p role="alert">{error}</p>;
  if (!data.length && orderId) return null;
  const rows = data.map(issue => <Card key={issue.id} className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        {!orderId && <Link className="font-semibold underline" href={"/admin/orders/" + issue.order_id}>
          {issue.orders?.order_number ?? "View order"}
        </Link>}
        <strong>{labels[issue.kind]}</strong>
        <Badge tone={issue.status === "open" ? "warn" : "good"}>{issue.status === "open" ? "Open" : "Resolved"}</Badge>
        <time className="text-sm text-slate-500" dateTime={issue.created_at}>{whenExactly(issue.created_at)}</time>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{issue.message}</p>
      {issue.status === "open" && <ResolveIssue id={issue.id}/>}
    </Card>);
  if (orderId) return <section aria-label="Order issues" className="mb-5 grid min-w-0 grid-cols-1 gap-3">
    <h2 className="font-display text-lg font-bold">Order issues</h2>
    {rows}
  </section>;
  return <RecordList mode="issue" empty={<Card className="p-5">No open order issues.</Card>} entries={data.map((issue, index) => ({
    id:issue.id, group:issue.kind, at:issue.created_at, row:rows[index],
    text:[issue.orders?.order_number, labels[issue.kind], issue.message].join(" "),
  }))}/>;
}
