import { readFileSync } from "node:fs";
import { join } from "node:path";

export const DEV_PROJECT_REF = "dyjhacbbedytcstxxjzl";
const blocked = (code) => { throw new Error("BLOCKED: " + code); };

function origin(value, code) {
  try {
    const u = new URL(value);
    if (u.username || u.password || u.search || u.hash || u.pathname !== "/") blocked(code);
    if (u.protocol !== "https:" && !(u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname))) blocked(code);
    return u.origin;
  } catch { blocked(code); }
}

/** Pure validation. Never include supplied values in errors. */
export function verifyTarget({ apiUrl, appUrl, expectedAppOrigin, cliRef, appEnv, attestation, requireCli = true }) {
  if (appEnv !== "staging") blocked("target.environment");
  if (origin(apiUrl, "target.api") !== `https://${DEV_PROJECT_REF}.supabase.co`) blocked("target.api");
  const appOrigin = origin(appUrl, "target.app");
  if (appOrigin !== origin(expectedAppOrigin, "target.expected-app")) blocked("target.app");
  if (requireCli && cliRef !== DEV_PROJECT_REF) blocked("target.cli");
  if (!attestation || attestation.projectRef !== DEV_PROJECT_REF ||
      attestation.appOrigin !== appOrigin || attestation.appEnv !== "staging") blocked("target.server-binding");
  return Object.freeze({ projectRef: DEV_PROJECT_REF, appOrigin });
}

/**
 * Requires a server-derived, no-store attestation. An operator-supplied BASE_URL
 * or public bundle alone does NOT prove the server's database target.
 * HTTP gates need no CLI link; CLI operations explicitly opt in.
 */
export async function verifyConfiguredTarget({ env = process.env, cwd = process.cwd(), request = fetch, requireCli = false } = {}) {
  const apiUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const appOrigin = origin(env.BASE_URL, "target.app");
  const expectedAppOrigin = origin(env.QA_APP_ORIGIN, "target.expected-app");
  if (appOrigin !== expectedAppOrigin) blocked("target.app");
  if (origin(apiUrl, "target.api") !== `https://${DEV_PROJECT_REF}.supabase.co`) blocked("target.api");
  if (env.APP_ENV !== "staging") blocked("target.environment");
  let cliRef;
  if (requireCli) {
  try { cliRef = readFileSync(join(cwd, "supabase", ".temp", "project-ref"), "utf8").trim(); }
  catch { blocked("target.cli-unavailable"); }
  if (cliRef !== DEV_PROJECT_REF) blocked("target.cli");
  }
  let attestation;
  try {
    const response = await request(appOrigin + "/api/qa/target", {
      redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!response.ok || response.url !== appOrigin + "/api/qa/target") blocked("target.server-binding");
    attestation = await response.json();
  } catch { blocked("target.server-binding"); }
  return verifyTarget({ apiUrl, appUrl: appOrigin, expectedAppOrigin, cliRef, appEnv: env.APP_ENV, attestation, requireCli });
}

/** Validate BOTH Auth and staff rows against an independent designation before any reset. */
export function verifyFixtureAccount({ target, manifest, entry, designation, user, profile }) {
  if (manifest?.projectRef !== target?.projectRef || target?.projectRef !== DEV_PROJECT_REF) blocked("account.project");
  if (!entry || !designation || !["manager", "order_staff"].includes(designation.role)) blocked("account.designation");
  const email = designation.email;
  if (typeof email !== "string" || !/^qa-(manager|order-staff)@jojo-usafi\.test$/.test(email)) blocked("account.email");
  if (entry.authUserId !== designation.authUserId || entry.adminProfileId !== designation.adminProfileId ||
      entry.email !== email || entry.role !== designation.role ||
      user?.id !== designation.authUserId || user?.email !== email ||
      user?.app_metadata?.qa_project_ref !== DEV_PROJECT_REF ||
      user?.app_metadata?.qa_fixture !== true ||
      profile?.id !== designation.adminProfileId || profile?.auth_user_id !== user.id ||
      profile?.email !== email || profile?.role !== designation.role || profile?.active !== true) blocked("account.identity");
  return Object.freeze({ authUserId: user.id, adminProfileId: profile.id, email, role: profile.role });
}

