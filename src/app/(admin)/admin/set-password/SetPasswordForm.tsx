"use client";

import { adoptPasswordLink, setPasswordForAccount, type PasswordAccount } from "@/lib/admin/password-account";
import { PendingContent } from "@/components/ui/Loader";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/ui/LoadingLink";
import { getBrowserSupabase } from "@/lib/supabase/client";

/**
 * Choosing a password, at the end of an email link.
 *
 * WHY THIS IS A CLIENT COMPONENT, WHICH THE REST OF THIS DASHBOARD IS NOT
 *
 * Supabase's default invitation template sends the session in the URL
 * **fragment** — `#access_token=…&refresh_token=…`. A fragment is never
 * transmitted to a server. That is not a Supabase quirk, it is what a fragment
 * is, and it means no server component, route handler or server action can ever
 * see an invitation link's tokens. Only the browser can.
 *
 * `createBrowserClient` reads that fragment on load and writes the session to
 * cookies, which is what makes the rest of the dashboard work afterwards. This
 * component waits for that to happen and then asks for a password.
 *
 * The `?code=` shape is handled server-side instead, in `/admin/auth/callback`,
 * and arrives here already signed in — so both paths end at the same form.
 *
 * WHAT IT REFUSES
 *
 * A password shorter than Supabase's own minimum, and two boxes that disagree.
 * Nothing more: an eight-character minimum with no character-class rules is
 * what current guidance actually says, and a rule demanding a capital letter
 * and a symbol produces `Password1!` in a shop rather than a better password.
 */

const INPUT = "admin-auth-input";

/** Supabase's own default. Stated here so the message can be specific. */
const MINIMUM = 8;

type Stage = "checking" | "ready" | "no-session" | "saving" | "done";

export function SetPasswordForm({ alreadySignedIn }: { alreadySignedIn: boolean }) {
  const [stage, setStage] = useState<Stage>("checking");
  const inFlight = useRef(false);
  const adoption = useRef<Promise<PasswordAccount | null> | null>(null);
  const [account, setAccount] = useState<PasswordAccount | null>(null);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Reuse this promise across Strict Mode effect replay; never adopt twice.
    if (!adoption.current) {
      adoption.current = adoptPasswordLink(getBrowserSupabase().auth, window.location.hash)
        .finally(() => window.history.replaceState(null, "", window.location.pathname));
    }
    void adoption.current.then(found => {
      if (cancelled) return;
      setAccount(found); setStage(found ? "ready" : "no-session");
    }).catch(() => {
      if (cancelled) return;
      setError("Could not verify the link or switch accounts. Sign out and reopen the invitation.");
      setStage("no-session");
    });
    return () => { cancelled = true; };
  }, [alreadySignedIn]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (inFlight.current || !account) return;
    setError(null);

    if (password.length < MINIMUM) {
      setError(`Use at least ${MINIMUM} characters. Longer is better than complicated.`);
      return;
    }
    if (password !== again) {
      setError("The two passwords are not the same.");
      return;
    }

    inFlight.current = true;
    setStage("saving");
    try {
    const { error: failed } = await setPasswordForAccount(getBrowserSupabase().auth, account.id, password);

    if (failed) {
      setStage("ready");
      setError(
        /should be different|same as the old/i.test(failed.message)
          ? "That is the password you already had. Choose a different one."
          : `It could not be saved: ${failed.message}`,
      );
      return;
    }

    // Do not announce success before the refreshed session can be read.

    /*
     * A FULL PAGE LOAD, AND ONLY AFTER THE SESSION IS READABLE.
     *
     * `updateUser` rotates the session, and the browser client writes the new
     * cookie asynchronously. A client-side `router.push` sent immediately after
     * it raced that write: the request for `/admin` arrived at middleware with
     * no usable cookie, and a staff member who had just chosen a password was
     * bounced to `/admin/sign-in?next=/admin`. It looked exactly like a broken
     * password.
     *
     * Asking for the session first waits for the write to settle, and
     * `location.assign` leaves the router's cache out of it entirely — the
     * browser makes a fresh request with the cookies it now has.
     */
    await getBrowserSupabase().auth.getSession();
    setStage("done");
    window.setTimeout(() => window.location.assign("/admin"), 600);
    } catch {
      setStage("ready");
      setError("The request could not finish. Your password may have been saved. Try signing in, or request a new link.");
    } finally {
      inFlight.current = false;
    }
  }

  if (stage === "checking") {
    return <p className="admin-auth-copy">Checking your link…</p>;
  }

  if (stage === "no-session") {
    return (
      <div className="space-y-3">
        <p
          role="alert"
          className="admin-auth-note admin-auth-warning"
        >
          {error ?? "This link is not valid any more. It may have been used already, or it may have expired."}
        </p>
        <Link
          href="/admin/forgot-password"
          className="admin-auth-submit"
        >
          Send me a new one
        </Link>
      </div>
    );
  }

  if (stage === "done") {
    return (
      <p
        role="status"
        className="admin-auth-note"
      >
        Saved. Taking you to the dashboard…
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="admin-auth-form">
      {account && <p role="status" className="admin-auth-note">{account.switched ? "Signed out the previous account. " : ""}Changing the password for {account.email}.</p>}
      {error && (
        <p
          role="alert"
          className="admin-auth-note admin-auth-error"
        >
          {error}
        </p>
      )}

      <div className="admin-auth-field">
        <label htmlFor="password" className="admin-auth-label">
          New password
        </label>
        <input
          id="password"
          type="password"
          disabled={stage === "saving"}
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={INPUT}
        />
        <p className="admin-auth-copy">
          At least {MINIMUM} characters. A few words you will remember beats something clever you
          will not.
        </p>
      </div>

      <div className="admin-auth-field">
        <label htmlFor="again" className="admin-auth-label">
          Type it again
        </label>
        <input
          id="again"
          disabled={stage === "saving"}
          type="password"
          autoComplete="new-password"
          required
          value={again}
          onChange={(event) => setAgain(event.target.value)}
          className={INPUT}
        />
      </div>

      <button
        type="submit"
        disabled={stage === "saving"} aria-busy={stage === "saving"}
        className="admin-auth-submit"
      >
        <PendingContent pending={stage === "saving"}>Save password</PendingContent>
      </button>
    </form>
  );
}
