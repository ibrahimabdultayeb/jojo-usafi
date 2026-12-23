import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

export interface PromiseRow { icon: IconName; title: string; note?: string }

/**
 * Delivery & Payment. Laptops (1024px and wider) keep the full card exactly as before.
 * Phones and tablets show plain rows instead - payment, delivery and genuine stock - each
 * with its icon in a soft circle, as in the approved redesign.
 */
export function PdpDeliveryCard({ title, rows, children }: {
  title: string; rows: PromiseRow[]; children: ReactNode;
}) {
  return (
    <>
      <section data-pdp="promises" aria-label={title} className="lg:hidden">
        <ul>
          {rows.map(row => (
            <li key={row.title}>
              <span aria-hidden className="pdp-promise-icon" data-icon={row.icon}><Icon name={row.icon} className="size-5" /></span>
              <span className="min-w-0">
                <b>{row.title}</b>
                {row.note && <span>{row.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section data-pdp="delivery" className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 max-lg:hidden sm:p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
        <div>{children}</div>
      </section>
    </>
  );
}
