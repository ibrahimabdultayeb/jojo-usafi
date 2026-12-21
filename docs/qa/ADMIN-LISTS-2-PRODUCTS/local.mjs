// Dedicated throwaway stack only. Never fall back to inherited app credentials.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";

const id = "jojo-al2p-c4b3e9";
const db = "supabase_db_" + id;
const url = "http://127.0.0.1:62321";
export const base = "http://127.0.0.1:3276";
const run = (cmd, args, input) => execFileSync(cmd, args, { input, encoding:"utf8", stdio:["pipe","pipe","pipe"] }).trim();
assert(!process.env.DOCKER_HOST && !process.env.DOCKER_CONTEXT);
assert.match(readFileSync("tmp/al2p/supabase/config.toml","utf8"), /^project_id = "jojo-al2p-c4b3e9"\s*$/m);
for (const [name, port] of [[db,62322], ["supabase_kong_" + id,62321]]) {
  assert.equal(run("docker",["port",name]).split(" -> ")[1],"127.0.0.1:" + port);
}
const status = JSON.parse(run("cmd.exe",["/d","/c","node_modules\\.bin\\supabase.cmd status --workdir tmp/al2p -o json"]));
assert.equal(status.API_URL, url);
if (!status.ANON_KEY || !status.SERVICE_ROLE_KEY) throw Error("Missing local keys");
export const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/SUPABASE|DATABASE_URL|POSTGRES/i.test(k))),
  NEXT_PUBLIC_SUPABASE_URL:url, NEXT_PUBLIC_SUPABASE_ANON_KEY:status.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY:status.SERVICE_ROLE_KEY, NEXT_TELEMETRY_DISABLED:"1" };
export function sql(input) {
  return run("docker",["exec","-i",db,"psql","-XAtq","-v","ON_ERROR_STOP=1","-U","postgres","-d","postgres"],input);
}
export const anon = () => createClient(url, status.ANON_KEY, {auth:{persistSession:false,autoRefreshToken:false}});
export async function login(role, suite = "default") {
  const admin = createClient(url, status.SERVICE_ROLE_KEY, {auth:{persistSession:false}});
  assert(["default","layouts","products","inventory","actions"].includes(suite));
  const email = "al2p." + suite + "." + role + "@example.test";
  const password = randomUUID() + "aA9!";
  const users = await admin.auth.admin.listUsers();
  if (users.error) throw users.error;
  const user = users.data.users.find(u => u.email === email);
  const result = user ? await admin.auth.admin.updateUserById(user.id, {password})
    : await admin.auth.admin.createUser({ email, password, email_confirm:true });
  if (result.error) throw result.error;
  if (!user && role !== "nonstaff") {
    const { error } = await admin.from("admin_profiles").insert({
      email, role, full_name:"Local QA " + role, active:true, auth_user_id:result.data.user.id,
    });
    if (error) throw error;
  }
  const client = anon();
  const session = await client.auth.signInWithPassword({ email, password });
  if (session.error) throw session.error;
  return { client, email, password, id:session.data.user.id };
}
