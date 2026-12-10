import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
type Auth = Pick<SupabaseClient<Database>["auth"], "getUser" | "getSession" | "setSession" | "signOut" | "updateUser">;
export interface PasswordAccount { id: string; email: string; switched: boolean }

/** A link takes precedence over an old browser session, including expired links. */
export async function adoptPasswordLink(auth: Auth, hash: string): Promise<PasswordAccount | null> {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (params.has("error") || params.has("error_description")) return null;
  const access = params.get("access_token"), refresh = params.get("refresh_token");
  if (access || refresh || params.has("type")) {
    if (!access || !refresh) return null;
    // Verify the link identity with Auth; never trust a decoded JWT or old cookie.
    const target = await auth.getUser(access);
    if (target.error || !target.data.user) return null;
    const existing = await auth.getSession();
    if (existing.error) return null;
    const switched = Boolean(existing.data.session && existing.data.session.user.id !== target.data.user.id);
    if (switched) {
      const signedOut = await auth.signOut({ scope: "local" });
      if (signedOut.error) throw new Error("Could not switch accounts. Sign out and reopen the invitation.");
    }
    const adopted = await auth.setSession({ access_token: access, refresh_token: refresh });
    if (adopted.error || adopted.data.session?.user.id !== target.data.user.id) return null;
    return { id: target.data.user.id, email: target.data.user.email ?? "the invited account", switched };
  }
  const current = await auth.getUser();
  return current.error || !current.data.user ? null : {
    id: current.data.user.id, email: current.data.user.email ?? "your account", switched: false,
  };
}

export async function setPasswordForAccount(auth: Auth, accountId: string, password: string) {
  const current = await auth.getUser();
  if (current.error || current.data.user?.id !== accountId) {
    return { error: { message: "The signed-in account changed. Reopen your link before choosing a password." } };
  }
  return auth.updateUser({ password });
}
