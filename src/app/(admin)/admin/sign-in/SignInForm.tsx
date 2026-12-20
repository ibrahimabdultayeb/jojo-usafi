"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { signInAction, type SignInState } from "./actions";
import { AuthLink, AuthSubmit, MessageSlot } from "./AuthMotion";

/** The one message that is about the email box rather than the password. */
const isEmailProblem = (error: string) => /email address you use/i.test(error);

export function SignInForm() {
  const [state, formAction, pending] = useActionState<SignInState, FormData>(signInAction, { error: null });
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Each failed attempt re-announces its message; typing again puts the help text back.
  const [attempt, setAttempt] = useState(0);
  const [edited, setEdited] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!state.error) return;
    setAttempt((count) => count + 1);
    setEdited(false);
    // The email is kept; focus goes to the box that needs typing next.
    (isEmailProblem(state.error) ? emailRef : passwordRef).current?.focus();
  }, [state]);
  const error = state.error && !edited ? state.error : null;
  const emailProblem = !!error && isEmailProblem(error);

  return (
    <>
      <form action={formAction} className="admin-auth-form">
        <div className="admin-auth-field">
          <label htmlFor="email" className="admin-auth-label">Email address</label>
          <input ref={emailRef} id="email" name="email" type="email" autoComplete="username" inputMode="email"
            autoCapitalize="none" spellCheck={false} required value={email}
            onChange={event => { setEmail(event.target.value); setEdited(true); }} disabled={pending}
            aria-invalid={emailProblem || undefined} aria-describedby={emailProblem ? "sign-in-error" : undefined}
            className="admin-auth-input" />
        </div>
        <div className="admin-auth-field">
          <label htmlFor="password" className="admin-auth-label">Password</label>
          <div className="admin-auth-password">
            <input ref={passwordRef} id="password" name="password" type={showPassword ? "text" : "password"}
              autoComplete="current-password" disabled={pending} required onChange={() => setEdited(true)}
              aria-invalid={(!!error && !emailProblem) || undefined} aria-describedby={error && !emailProblem ? "sign-in-error" : undefined}
              className="admin-auth-input" />
            <button type="button" className="admin-auth-reveal" aria-controls="password"
              disabled={pending} aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((visible) => !visible)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {showPassword && <path d="m3 3 18 18" />}
              </svg>
            </button>
          </div>
        </div>
        <AuthLink href="/admin/forgot-password" className="admin-auth-link admin-auth-forgot">Forgot password?</AuthLink>
        <AuthSubmit label="Open your workspace" pending={pending} qaAnchor="admin-sign-in-submit"
          result={state.error ? "failed" : null} resultKey={state} />
      </form>
      {/* The error takes the help text's place under the button: the form above never moves. */}
      <MessageSlot id="sign-in-error" message={error} attempt={attempt} className="admin-auth-slot-help">
        <p className="admin-auth-help">Need access? Ask the Owner to add you as a staff member.<br />Your workspace password is separate from your email password.</p>
      </MessageSlot>
    </>
  );
}
