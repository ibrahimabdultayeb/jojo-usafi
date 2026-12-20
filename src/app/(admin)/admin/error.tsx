"use client";

import { AdminRecovery } from "@/components/admin/AdminShell";
import { PageRecovery } from "@/components/ui/PageRecovery";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <AdminRecovery><PageRecovery reset={reset} admin/></AdminRecovery>;
}
