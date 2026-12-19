"use client";

import { useState, useTransition } from "react";
import { resolveIssue } from "@/lib/admin/resolve-issue";
import { Button } from "../ui";

export function ResolveIssue({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return <div className="mt-3">
    <Button busy={pending} disabled={pending} onClick={() => start(async () => {
      setError(null);
      try { setError(await resolveIssue(id)); }
      catch { setError("Could not resolve this issue. Check your connection and try again."); }
    })}>Resolve</Button>
    {error && <p className="mt-2" role="alert">{error}</p>}
  </div>;
}
