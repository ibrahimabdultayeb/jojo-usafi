"use client";

import { AdminRecovery } from "@/components/admin/AdminShell";
import { CatalogueRecovery } from "@/components/admin/CatalogueStates";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <AdminRecovery><CatalogueRecovery reset={reset}/></AdminRecovery>;
}
