import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import type { CSSProperties } from "react";
import { AdminState } from "./AdminState";
import { Badge, Card } from "./ui";
import { Icon, type IconName } from "@/components/ui/Icon";
import { can, type Role } from "@/lib/admin/permissions";
import { formatTsh, whenExactly } from "@/lib/admin/format";
import { STAGE_LABEL, STAGE_TONE, orderTotals } from "@/lib/admin/model";
import type { AdminSnapshot, StockActivityEntry } from "@/lib/admin/orders";

export interface OverviewProps {
  name: string; role: Role; snapshot: AdminSnapshot; lowStock: number; outOfStock: number; missingImages: number; stockActivity: StockActivityEntry[]; now: string;
}
export function AdminOverview({name,role,snapshot,lowStock,outOfStock,missingImages,stockActivity,now}: OverviewProps) {
  const date = new Date(now);
  const hour = Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Dar_es_Salaam",hour:"numeric",hourCycle:"h23"}).format(date));
  const greeting = hour<12?"morning":hour<17?"afternoon":"evening";
  const count = snapshot.counts;
  const showProducts = can(role,"products.view");
  const summary = [
    {label:"New orders",value:count.new,color:"#8bbcff",icon:"bag" as const,href:"/admin/orders?stage=new"},
    {label:"Awaiting confirmation",value:count.awaiting_confirmation,color:"#e4ba76",icon:"clock" as const,href:"/admin/orders?stage=awaiting_confirmation"},
    {label:"Being prepared",value:count.preparing,color:"#baa0ee",icon:"package" as const,href:"/admin/orders?stage=preparing"},
    {label:"Out for delivery",value:count.out_for_delivery,color:"#7ad3d6",icon:"truck" as const,href:"/admin/orders?stage=out_for_delivery"},
    {label:"Need attention",value:count.delivery_failed,color:"#f0a0b2",icon:"shield" as const,href:"/admin/orders?stage=delivery_failed"},
    ...(showProducts?[{label:"Low stock",value:lowStock,color:"#e4ba76",icon:"store" as const,href:"/admin/products?filter=low-stock"}]:[]),
  ];
  const attention: {title:string;detail:string;count:number;href:string;cta:string;icon:IconName}[] = [
    {title:"New orders to review",detail:"Check the items and contact the customer to confirm.",count:count.new,href:"/admin/orders?stage=new",cta:"Review",icon:"bag" as const},
    {title:"Waiting for confirmation",detail:"Follow up with customers who have not confirmed yet.",count:count.awaiting_confirmation,href:"/admin/orders?stage=awaiting_confirmation",cta:"Follow up",icon:"phone" as const},
    {title:"Confirmed orders to prepare",detail:"These orders are ready to be picked and packed.",count:count.confirmed,href:"/admin/orders?stage=confirmed",cta:"Prepare",icon:"package" as const},
    {title:"Deliveries need attention",detail:"Review what happened and the recorded stock outcome.",count:count.delivery_failed,href:"/admin/orders?stage=delivery_failed",cta:"Review",icon:"truck" as const},
    ...(showProducts?[
      {title:"Products running low",detail:"Check available quantities and arrange replenishment.",count:lowStock,href:"/admin/products?filter=low-stock",cta:"View stock",icon:"store" as const},
      {title:"Products out of stock",detail:"These products cannot currently be ordered.",count:outOfStock,href:"/admin/products?filter=out-of-stock",cta:"View stock",icon:"package" as const},
      {title:"Products missing images",detail:"Add an approved photograph before showing them in the shop.",count:missingImages,href:"/admin/products?filter=missing-image",cta:"Review",icon:"image" as const},
    ]:[]),
  ].filter(item=>item.count>0);
  return <div className="admin-page">
    <div className="admin-overview-header"><div><p>{date.toLocaleDateString("en-GB",{timeZone:"Africa/Dar_es_Salaam",weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p><h1>Good {greeting}{name?`, ${name.trim().split(/\s+/)[0]}`:""}</h1></div><Link href="/admin/orders?stage=new" className="admin-link-button"><Icon name="bag"/>Open new orders</Link></div>
    <div className="admin-summary">{summary.map(item=><Link key={item.label} href={item.href} style={{"--stat-accent":item.color} as CSSProperties}><span className="admin-summary-label"><span className="admin-summary-icon"><Icon name={item.icon}/></span>{item.label}</span><strong>{item.value}</strong></Link>)}</div>
    <div className="admin-overview-grid">
      <div className="admin-overview-column">
      <Card className="admin-attention-card"><div className="admin-card-heading"><h2>Needs your attention</h2><span>{attention.length} {attention.length===1?"area":"areas"}</span></div>{attention.length?<AnimatedList>{attention.map(item=><div className="admin-attention-row" key={item.title}><span className="admin-attention-icon"><Icon name={item.icon}/></span><div><strong>{item.count} · {item.title}</strong><p>{item.detail}</p></div><Link href={item.href}>{item.cta}</Link></div>)}</AnimatedList>:<AdminState compact fillPage={false} tone="good" icon="check" title="You’re all caught up" body="There are no order or stock issues to review right now."/>}</Card>
        <Card className="admin-recent-card"><div className="admin-card-heading"><h2>Recent orders</h2><Link href="/admin/orders">All orders</Link></div>{snapshot.recent.length?<AnimatedList>{snapshot.recent.map(order=><Link className="admin-recent-row" key={order.id} href={`/admin/orders/${order.id}`}><span className="admin-recent-identity"><strong>{order.number}</strong><span>{order.customer.name}</span></span><span className="admin-recent-detail"><strong>{formatTsh(orderTotals(order).total)}</strong><Badge tone={STAGE_TONE[order.stage]}>{STAGE_LABEL[order.stage]}</Badge></span></Link>)}</AnimatedList>:<AdminState compact fillPage={false} icon="bag" title="Ready for your first order" body="New customer orders will appear here with their latest status."/>}</Card>
      </div>
      <div className="admin-overview-column">
        {can(role,"analytics.view") && <Card className="admin-sales"><h2>Collected today</h2><strong>{formatTsh(snapshot.todaySalesTzs)}</strong><p>Payments collected today in Dar es Salaam. Excludes unpaid and cancelled orders.</p><div><span>Cash · {formatTsh(snapshot.cashTzs)}</span><span>Digital · {formatTsh(snapshot.digitalTzs)}</span></div></Card>}
        {showProducts && <Card className="admin-stock-card"><div className="admin-card-heading"><h2>Recent stock activity</h2><Link href="/admin/inventory">View stock</Link></div>{stockActivity.length?<AnimatedList>{stockActivity.map(entry=><div className="admin-stock-row" key={entry.id}><strong className={entry.delta>0?"text-lime-700":"text-slate-600"}>{entry.delta===0?`${entry.reservedDelta>0?"+":""}${entry.reservedDelta} reserved`:`${entry.delta>0?"+":""}${entry.delta}`}</strong><span>{entry.name}<small>{entry.reason} · {entry.by}</small><small>{whenExactly(entry.at)}</small></span></div>)}</AnimatedList>:<AdminState compact fillPage={false} icon="store" title="No stock activity yet" body="Stock received, reservations and adjustments will appear here."/>}</Card>}
      </div>
    </div>
  </div>;
}
