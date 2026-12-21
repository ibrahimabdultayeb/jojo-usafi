import { getRecentAuditActivity } from "@/lib/admin/audit-activity";
import { RecordList } from "@/components/admin/toolbar/RecordList";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/admin/ui";
import { getRecentActivity, getRecentStockActivity } from "@/lib/admin/orders";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { whenExactly } from "@/lib/admin/format";
import { adminLocale } from "@/lib/admin/locale";
import { fill, getDictionary } from "@/lib/i18n";
export async function generateMetadata(){
 return {title:getDictionary(await adminLocale()).admin.activity.title};
}
export default async function ActivityPage(){
 const [staff,locale]=await Promise.all([currentStaff(),adminLocale()]);
 const t=getDictionary(locale).admin.activity;
 const signed=(n:number)=>`${n>0?"+":""}${n}`;
 const [orders,stock,audit]=await Promise.all([getRecentActivity(50,locale),staff&&can(staff.role,"products.view")?getRecentStockActivity(50):[],getRecentAuditActivity(locale)]);
 const rows=[...audit.map(e=>({...e,group:"audit",key:`audit-${e.id}`})),...orders.map(e=>({...e,changes:null,group:"orders",key:`order-${e.at}-${e.text}`})),...stock.map(e=>({changes:null,group:"inventory",key:e.id,at:e.at,text:fill(t.stock,{name:e.name,reason:e.reason,delta:signed(e.delta),reserved:signed(e.reservedDelta)}),by:e.by,href:`/admin/products/${encodeURIComponent(e.sku)}`}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,50);
 return <AdminPage title={t.title} subtitle={t.subtitle}>{rows.length?<RecordList mode="activity" entries={rows.map(e => ({
   id:e.key, group:e.group, at:e.at, actor:e.by, text:e.text + " " + e.by,
   row: (
     <>
       {e.changes ? (
         <details>
           <summary className="min-h-11 cursor-pointer py-2.5"><strong>{e.text}</strong></summary>
           {e.href && <Link href={e.href} className="underline">{t.openProduct}</Link>}
           {e.changes.length ? (
             <dl className="my-2 space-y-2">
               {e.changes.map(change => (
                 <div key={change.label}>
                   <dt className="font-semibold">{change.label}</dt>
                   <dd>{change.from} → {change.to}</dd>
                 </div>
               ))}
             </dl>
           ) : <p>{t.noDetails}</p>}
         </details>
       ) : e.href ? <Link href={e.href}><strong>{e.text}</strong></Link> : <strong>{e.text}</strong>}
       <p>{e.by} · {whenExactly(e.at, locale)}</p>
     </>
   ),
 }))}/>:<EmptyState icon="activityLog" title={t.emptyTitle} body={t.emptyBody}/>}</AdminPage>;
}
