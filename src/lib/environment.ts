/**
 * Which deployment this is.
 *
 * Read from `APP_ENV`, and **anything that is not the literal string
 * "production" is treated as staging**. That default is the point of the file:
 * a deployment nobody has labelled is a deployment nobody has decided about,
 * and the safe answer for an undecided deployment is "do not let Google index
 * this shop".
 *
 * The cost of the default being wrong is asymmetric, which is why it falls this
 * way. A staging site that gets indexed puts unconfirmed prices, development
 * orders and a half-finished catalogue into search results, and the damage is
 * done before anybody notices. A production site that is accidentally marked
 * staging is invisible — which is worse in the moment but obvious within a day,
 * checkable in one request, and fixed by setting one variable.
 *
 * `APP_ENV=production` therefore appears in the launch checklist as a step, not
 * as an assumption.
 */

export type AppEnvironment = "production" | "staging";

export function appEnvironment(): AppEnvironment {
  return process.env.APP_ENV === "production" ? "production" : "staging";
}

/** True on anything that is not the real shop. Decides indexing, and nothing else. */
export function isStaging(): boolean {
  return appEnvironment() !== "production";
}

function requireHttpsOrigin(value: string | undefined, variable: string): URL {
  const error = `${variable} must be an HTTPS origin in production.`;
  if (!value || !URL.canParse(value)) throw new Error(error);
  const origin = new URL(value);
  if (origin.protocol !== "https:" || origin.href !== `${origin.origin}/`) {
    throw new Error(error);
  }
  return origin;
}

/** Keep test stock, customers and orders outside the production storefront. */
export function validateProductionEnvironment(env: Record<string, string | undefined> = process.env): void {
  if (env.APP_ENV !== "production") return;

  if (env.VERCEL_ENV === "preview") {
    throw new Error("A Vercel preview must use APP_ENV=staging.");
  }

  // 15 Dec 2026: the Owner chose to promote the existing Supabase project to
  // production after erasing its test orders, customers, stock history and QA
  // machinery (launch reset). The old "must not be the staging project" refusal
  // was therefore removed. Previews are still barred from APP_ENV=production above,
  // so a preview can never present itself as the live shop.
  requireHttpsOrigin(env.NEXT_PUBLIC_SUPABASE_URL, "NEXT_PUBLIC_SUPABASE_URL");
  requireHttpsOrigin(env.NEXT_PUBLIC_SITE_URL, "NEXT_PUBLIC_SITE_URL");
}
