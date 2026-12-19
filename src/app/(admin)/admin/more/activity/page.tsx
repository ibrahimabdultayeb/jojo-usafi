import { getRecentAuditActivity } from "@/lib/admin/audit-activity";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { Card, EmptyState } from "@/components/admin/ui";
import { getRecentActivity, getRecentStockActivity } from "@/lib/admin/orders";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { whenExactly } from "@/lib/admin/format";
export const metadata={title:"Activity Log"};
export default async function ActivityPage(){
 const staff=await currentStaff();
 const [orders,stock,audit]=await Promise.all([getRecentActivity(50),staff&&can(staff.role,"products.view")?getRecentStockActivity(50):[],getRecentAuditActivity()]);
 const rows=[...audit.map(e=>({...e,key:`audit-${e.id}`})),...orders.map(e=>({...e,changes:null,key:`order-${e.at}-${e.text}`})),...stock.map(e=>({changes:null,key:e.id,at:e.at,text:`${e.name} · ${e.reason} · ${e.delta>0?"+":""}${e.delta} on hand, ${e.reservedDelta>0?"+":""}${e.reservedDelta} reserved`,by:e.by,href:`/admin/products/${encodeURIComponent(e.sku)}`}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,50);
 return (
   <AdminPage title="Activity log" subtitle="The latest 50 recorded events visible to your role.">
     {rows.length ? (
       <Card>
         <AnimatedList as="ol" className="admin-timeline">
           {rows.map(e => (
             <li key={e.key} className="min-w-0 [overflow-wrap:anywhere]">
               {e.changes ? (
                 <details>
                   <summary className="cursor-pointer py-2"><strong>{e.text}</strong></summary>
                   {e.href && <Link href={e.href} className="underline">Open product</Link>}
                   {e.changes.length ? (
                     <dl className="my-2 space-y-2">
                       {e.changes.map(change => (
                         <div key={change.label}>
                           <dt className="font-semibold">{change.label}</dt>
                           <dd>{change.from} → {change.to}</dd>
                         </div>
                       ))}
                     </dl>
                   ) : <p>Details were not recorded for this older entry</p>}
                 </details>
               ) : e.href ? <Link href={e.href}><strong>{e.text}</strong></Link> : <strong>{e.text}</strong>}
               <p>{e.by} · {whenExactly(e.at)}</p>
             </li>
           ))}
         </AnimatedList>
       </Card>
     ) : <EmptyState icon="clock" title="No activity yet" body="Order updates and stock movements will appear here as your team works."/>}
   </AdminPage>
 );
}
