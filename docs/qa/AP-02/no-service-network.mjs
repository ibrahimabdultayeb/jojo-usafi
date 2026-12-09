// Build-only guard: keep the AP-02b no-service-call constraint explicit.
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";

const configured = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : "";
function check(input) {
  let host = "";
  if (typeof input === "string" || input instanceof URL) {
    try { host = new URL(input).hostname; } catch { return; }
  } else if (input?.url) {
    host = new URL(input.url).hostname;
  } else {
    host = (input?.hostname ?? input?.host ?? "").split(":")[0];
  }
  if (host && (host === configured || /(^|\.)(supabase\.(co|com|in)|vercel\.(com|app)|vercel-insights\.com)$/.test(host))) {
    throw new Error("AP-02b: remote service request blocked by the no-service-call build guard");
  }
}
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  check(input);
  return originalFetch(input, init);
};
for (const client of [http, https]) for (const method of ["request", "get"]) {
  const original = client[method];
  client[method] = function (...args) {
    check(args[0]);
    if (typeof args[1] === "object") check(args[1]);
    return original.apply(this, args);
  };
}
syncBuiltinESMExports();
