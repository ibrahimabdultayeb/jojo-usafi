"use client";

import Link from "@/components/ui/LoadingLink";
import { useActionState, useEffect, useRef, useState } from "react";
import { Appear } from "@/components/admin/motion/Appear";
import { ROLE_LABELS } from "@/lib/admin/permissions";
import { claimOwnerAction, type ClaimState } from "./actions";
import { AuthStack, AuthSubmit, MessageSlot } from "../sign-in/AuthMotion";

export function ClaimOwnerForm({ suggestedName }: { suggestedName: string }) {
  const [state, formAction, pending] = useActionState<ClaimState, FormData>(claimOwnerAction, {
    error: null,
    claimed: null,
  });
  const [attempt, setAttempt] = useState(0);
  const [edited, setEdited] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setEdited(false);
    if (state.error) { setAttempt((count) => count + 1); nameRef.current?.focus(); }
    if (state.claimed) doneRef.current?.focus();
  }, [state]);
  const error = state.error && !edited ? state.error : null;

  return (
    <AuthStack view={state.claimed ? "claimed" : "form"}>
      <Appear show={!state.claimed} from="none">
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="fullName" className="block text-sm font-medium text-slate-900">
              Your full name
            </label>
            <input
              ref={nameRef}
              id="fullName"
              name="fullName"
              type="text"
              required
              defaultValue={suggestedName}
              autoComplete="name"
              onChange={() => setEdited(true)}
              aria-invalid={!!error || undefined}
              aria-describedby={error ? "setup-error" : undefined}
              className="min-h-12 w-full rounded-2xl border border-[var(--admin-edge)] bg-[var(--admin-page)] px-4 text-base text-slate-900 outline-none placeholder:text-slate-400 focus-visible:border-brand-600 focus-visible:ring-2 focus-visible:ring-brand-600/30"
            />
            {/* An error takes the hint's place under the box, so the button never moves. */}
            <MessageSlot id="setup-error" message={error} attempt={attempt}>
              <p className="text-xs text-slate-500">
                This is the name that appears beside everything you do in the shop&rsquo;s records.
              </p>
            </MessageSlot>
          </div>

          <AuthSubmit label="Make this the Owner account" pending={pending} hold={!!state.claimed}
            result={state.claimed ? "done" : state.error ? "failed" : null} resultKey={state}
            className="min-h-12 w-full admin-setup-action px-6 text-base font-medium" />
        </form>
      </Appear>

      <Appear show={!!state.claimed}>
        <div ref={doneRef} tabIndex={-1} className="space-y-4 outline-none">
          {state.claimed && <>
            <p className="rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-900">
              Done. <span className="font-medium">{state.claimed.fullName}</span> is now the{" "}
              {ROLE_LABELS[state.claimed.role]} of Jojo Usafi.
            </p>
            <p className="text-sm text-slate-600">
              Every other staff account is added from inside the dashboard. This setup screen is
              finished and will not appear again.
            </p>
            <Link
              href="/admin"
              className="flex min-h-12 items-center justify-center admin-setup-action px-6 text-base font-medium"
            >
              Go to the dashboard
            </Link>
          </>}
        </div>
      </Appear>
    </AuthStack>
  );
}
