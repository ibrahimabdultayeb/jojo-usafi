"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Appear } from "@/components/admin/motion/Appear";
import { requestPasswordLinkAction, type ForgotState } from "./actions";
import { AuthStack, AuthSubmit, useAuthMessage } from "../sign-in/AuthMotion";

/**
 * Two lines and one button, sized for a phone held in one hand — the same
 * shape as the sign-in form beside it, because somebody arrives here from
 * there and should not feel they have changed application.
 */

const INPUT = "admin-auth-input";

export function ForgotPasswordForm({ problem }: { problem?: string }) {
  const [state, formAction, pending] = useActionState<ForgotState, FormData>(requestPasswordLinkAction, {
    sent: false,
    error: null,
  });

  const [email, setEmail] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [edited, setEdited] = useState(false);
  const say = useAuthMessage();
  const emailRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  const sentView = state.sent && !showForm;

  useEffect(() => {
    if (state.sent) setShowForm(false);
    setEdited(false);
    if (state.error) emailRef.current?.focus();
  }, [state]);
  // Errors take the subtitle's place, so the form never moves.
  useEffect(() => { say(state.error && !edited && !sentView ? state.error : null); }, [state, edited, sentView, say]);
  useEffect(() => {
    if (sentView) sentRef.current?.focus();
    else if (showForm) emailRef.current?.focus();
  }, [sentView, showForm]);

  return (
    <AuthStack view={sentView ? "sent" : "form"}>
      <Appear show={!sentView} from="none">
        <form action={formAction} className="admin-auth-form">
          {/*
            Sent here by the callback when a link could not be honoured. It never
            says which of the four reasons applied — expired, already used, forged,
            mistyped — because telling somebody holding a stolen link how close they
            are is the one thing this screen must not do.
          */}
          {problem === "link" && (
            <p
              role="alert"
              className="admin-auth-note admin-auth-warning"
            >
              That link did not work. It may have been used already, or it may have expired. Ask for a
              new one below.
            </p>
          )}

          <div className="admin-auth-field">
            <label htmlFor="email" className="admin-auth-label">
              Email address
            </label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              value={email}
              onChange={event => { setEmail(event.target.value); setEdited(true); }}
              disabled={pending}
              type="email"
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              aria-invalid={(!!state.error && !edited) || undefined}
              aria-describedby={state.error && !edited ? "admin-auth-message" : undefined}
              className={INPUT}
              placeholder="you@example.com"
            />
          </div>

          {/* The ✓ stays only while the form leaves for "check your email"; back again, it says Email Me A Link. */}
          <AuthSubmit label="Email me a link" pending={pending} hold={sentView}
            result={state.sent ? "done" : state.error ? "failed" : null} resultKey={state} />
        </form>
      </Appear>
      <Appear show={sentView}>
        <div ref={sentRef} tabIndex={-1} className="space-y-3 outline-none">
          <p
            role="status"
            className="admin-auth-note"
          >
            If that address has a Jojo Usafi account, a link is on its way. Open it on this phone or
            computer and you will be asked to choose a password.
          </p>
          <p className="admin-auth-copy">
            The link works once and stops working after an hour. If it does not arrive, check the
            spam folder and then ask for another.
          </p>
          <button type="button" className="admin-auth-submit" onClick={() => setShowForm(true)}>Use another email or request a new link</button>
        </div>
      </Appear>
    </AuthStack>
  );
}
