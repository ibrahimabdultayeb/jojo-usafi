import type { Dictionary } from "@/lib/i18n";

export const stages = ["out","now","soon","stocked"] as const;

export function reorderControls({adminReorder:t, adminToolbar:bar}: Dictionary, manage:boolean) {
  const columns = stages.map((value,i) => ({
    value, label:[t.out,t.orderNow,t.soon,t.stocked][i],
  }));
  return {
    columns,
    facets:[
      { key:"urgency", label:t.priority, options:columns },
      ...(manage ? [{ key:"filter", label:bar.stock, options:[{value:"slow",label:t.slow}] }] : []),
    ],
    sorts:[
      { value:"priority", label:t.priority }, { value:"name", label:bar.name },
      { value:"sku", label:bar.sku }, { value:"available", label:bar.available },
    ],
  };
}
