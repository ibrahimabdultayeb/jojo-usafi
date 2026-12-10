import { execFileSync } from "node:child_process";

export function assertLoopback(value, protocols = ["http:", "https:"]) {
  let url;
  try { url = new URL(value); } catch { throw new Error("BLOCKED: local URL missing/invalid"); }
  if (!["127.0.0.1", "localhost"].includes(url.hostname) || !protocols.includes(url.protocol)) {
    throw new Error("BLOCKED: local mode requires a loopback host");
  }
  return url;
}
export function sanitizedEnvironment(source = process.env) {
  const env = { ...source };
  for (const name of Object.keys(env)) {
    if (/SUPABASE|DATABASE_URL|^PG|GOOGLE|SHEET|^S3_|^AWS_|OPENAI_API_KEY|PROXY|^DOCKER_/i.test(name)) delete env[name];
  }
  env.DOCKER_HOST = process.platform === "win32" ? "npipe:////./pipe/dockerDesktopLinuxEngine" : "unix:///var/run/docker.sock";
  env.SUPABASE_ACCESS_TOKEN = "";
  env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "";
  env.SUPABASE_SERVICE_ROLE_KEY = "";
  env.INSPECT_REAL_SHEET = "0";
  env.APP_ENV = "local";
  env.QA_DB_LOCAL = "1";
  env.NEXT_PUBLIC_SITE_URL = env.BASE_URL = env.QA_APP_ORIGIN = "http://localhost:3003";
  return env;
}
export function localStatusEnvironment() {
  const clean = sanitizedEnvironment();
  assertLoopback(clean.NEXT_PUBLIC_SUPABASE_URL);
  const command = process.platform === "win32" ? "cmd.exe" : "npx";
  const args = process.platform === "win32"
    ? ["/d", "/s", "/c", "npx --no-install supabase status -o env"]
    : ["--no-install", "supabase", "status", "-o", "env"];
  let output;
  try { output = execFileSync(command, args, { env: clean, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch { throw new Error("BLOCKED: local Supabase status failed (start the local stack)"); }
  const values = {};
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^([A-Z_]+)="(.*)"$/);
    if (match) values[match[1]] = match[2];
  }
  const api = assertLoopback(values.API_URL);
  assertLoopback(values.DB_URL, ["postgres:", "postgresql:"]);
  if (!values.ANON_KEY || !values.SERVICE_ROLE_KEY) throw new Error("BLOCKED: local credentials missing");
  return { ...clean, NEXT_PUBLIC_SUPABASE_URL: api.origin,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: values.ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: values.SERVICE_ROLE_KEY,
    DATABASE_URL: values.DB_URL };
}
export function assertLocalEnvironment() {
  if (process.env.QA_DB_LOCAL !== "1" || process.env.APP_ENV !== "local" || process.env.SUPABASE_ACCESS_TOKEN) {
    throw new Error("BLOCKED: local runner context required");
  }
  return assertLoopback(process.env.NEXT_PUBLIC_SUPABASE_URL);
}
export function localFetch(baseFetch = globalThis.fetch) {
  const origin = assertLocalEnvironment().origin;
  return async (input, init) => {
    assertLocalEnvironment();
    const url = assertLoopback(typeof input === "string" || input instanceof URL ? input : input.url);
    if (url.origin !== origin) throw new Error("BLOCKED: request outside local Supabase origin");
    return baseFetch(input, { ...init, redirect: "error" });
  };
}
