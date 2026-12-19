import { getRecentAuditActivity } from "@/lib/admin/audit-activity";
import { RecordList } from "@/components/admin/toolbar/RecordList";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/admin/ui";
import { getRecentActivity, getRecentStockActivity } from "@/lib/admin/orders";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { whenExactly } from "@/lib/admin/format";
export const metadata={title:"Activity log"};
export default async function ActivityPage(){
 const staff=await currentStaff();
 const [orders,stock,audit]=await Promise.all([getRecentActivity(50),staff&&can(staff.role,"products.view")?getRecentStockActivity(50):[],getRecentAuditActivity()]);
 const rows=[...audit.map(e=>({...e,group:"audit",key:`audit-${e.id}`})),...orders.map(e=>({...e,group:"orders",key:`order-${e.at}-${e.text}`})),...stock.map(e=>({group:"inventory",key:e.id,at:e.at,text:`${e.name} · ${e.reason} · ${e.delta>0?"+":""}${e.delta} on hand, ${e.reservedDelta>0?"+":""}${e.reservedDelta} reserved`,by:e.by,href:`/admin/products/${encodeURIComponent(e.sku)}`}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,50);
 return <AdminPage title="Activity log" subtitle="The latest 50 recorded events visible to your role.">{rows.length?<RecordList mode="activity" entries={rows.map(e => ({
   id:e.key, group:e.group, at:e.at, actor:e.by, text:e.text + " " + e.by,
   row: <li key={e.key}>{e.href?<Link href={e.href}><strong>{e.text}</strong></Link>:<strong>{e.text}</strong>}<p>{e.by} · {whenExactly(e.at)}</p></li>,
 }))}/>:<EmptyState icon="clock" title="No activity yet" body="Order updates and stock movements will appear here as your team works."/>}</AdminPage>;
}
