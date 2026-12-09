/**
 * QA target attestation: WHICH database is this running server actually using?
 *
 * The shared-data test gates (`scripts/lib/target-verify.mjs`) refuse to write
 * anything until the server they are about to drive confirms, from its own
 * configuration, that it points at the recorded development project. An
 * operator-supplied BASE_URL or the public bundle alone cannot prove that.
 *
 * Reveals nothing secret: the project ref is already the hostname of the public
 * Supabase URL, APP_ENV is a deployment label and the origin is the address the
 * caller already used. Outside staging there is deliberately NO attestation, so
 * production never advertises a QA surface.
 */

export interface TargetAttestation {
  readonly projectRef: string;
  readonly appOrigin: string;
  readonly appEnv: "staging";
}

/** The only environment names consulted; `process.env` satisfies this directly. */
export interface TargetEnv {
  readonly APP_ENV?: string;
  readonly NEXT_PUBLIC_SUPABASE_URL?: string;
  readonly NEXT_PUBLIC_SITE_URL?: string;
}

const SUPABASE_SUFFIX = ".supabase.co";

/** The project ref is the first label of the public API hostname, or null. */
export function projectRefFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return null;
  }
  if (!hostname.endsWith(SUPABASE_SUFFIX)) return null;
  const ref = hostname.slice(0, -SUPABASE_SUFFIX.length);
  return /^[a-z0-9]+$/.test(ref) ? ref : null;
}

/**
 * Pure: no I/O, no secrets. `requestOrigin` is the origin the request arrived
 * on; `NEXT_PUBLIC_SITE_URL`, when set, is the canonical origin and wins.
 */
export function targetAttestation(env: TargetEnv, requestOrigin: string): TargetAttestation | null {
  if (env.APP_ENV !== "staging") return null;
  const projectRef = projectRefFromUrl(env.NEXT_PUBLIC_SUPABASE_URL);
  if (!projectRef) return null;

  let appOrigin = requestOrigin;
  if (env.NEXT_PUBLIC_SITE_URL) {
    try {
      appOrigin = new URL(env.NEXT_PUBLIC_SITE_URL).origin;
    } catch {
      // An unparsable site URL must not hide the real origin; keep the request's.
    }
  }
  return { projectRef, appOrigin, appEnv: "staging" };
}
