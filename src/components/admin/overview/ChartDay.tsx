"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { KpiMiniLine, type KpiMiniLineProps } from "../charts/KpiMiniLine";

type Cursor = { selectedDay?: string; onDayChange: (day: string) => void };
const Selection = createContext<Cursor | null>(null);

export function ChartDay({ period, children }: { period: string; children: ReactNode }) {
  const [cursor, setCursor] = useState<{ period: string; day?: string }>({ period });
  if (cursor.period !== period) setCursor({ period });
  return <Selection.Provider value={{
    selectedDay: cursor.period === period ? cursor.day : undefined,
    onDayChange: day => setCursor({ period, day }),
  }}>{children}</Selection.Provider>;
}

export const useChartDay = () => useContext(Selection) ?? {};

export function Mini(props: KpiMiniLineProps) {
  const day = useChartDay();
  return <KpiMiniLine {...props} {...day} compact={props.compact ?? true}/>;
}
