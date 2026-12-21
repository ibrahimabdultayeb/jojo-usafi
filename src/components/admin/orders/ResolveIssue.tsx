"use client";

import { useState, useTransition } from "react";
import { resolveIssue } from "@/lib/admin/resolve-issue";
import { useToolbarCopy } from "../toolbar/useAdminList";
import { Appear } from "../motion/Appear";
import { useAdminToast } from "../motion/Toast";
import { Button } from "../ui";

export function ResolveIssue({ id, onSaved }: { id:string; onSaved:()=>void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { toast, copy } = useAdminToast();
  const t = useToolbarCopy().admin.issues;
  function resolve() {
    setError(null);
    start(async () => {
      let message;
      try { message = await resolveIssue(id); }
      catch { message = t.offline; }
      if (!message) {
        onSaved();
        toast({ message: copy.done });
        return;
      }
      setError(message);
      toast({ message, error: true, retry: () => document.getElementById("resolve-" + id)?.querySelector("button")?.click() });
    });
  }
  return <div className="mt-3" id={"resolve-" + id}>
    <Button state={pending ? "busy" : error ? "failed" : "idle"} onClick={resolve}>{t.resolve}</Button>
    <Appear show={!!error}><p className="mt-2" role="alert">{error}</p></Appear>
  </div>;
}
