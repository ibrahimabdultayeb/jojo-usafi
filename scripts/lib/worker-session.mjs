import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { assertMutationSession } from "./gate-session.mjs";
/** Process-scoped broker: Vitest provide/inject transports the capability.
 * No credential or capability file on disk. Every worker request rechecks the
 * original session and the same remote lease; it never acquires a second lease.
 */
export async function serveWorkerSession(session) {
  assertMutationSession(session);
  const token = randomBytes(32).toString("hex");
  const server = createServer(async (req, res) => {
    const supplied = req.headers.authorization ?? "";
    const expected = "Bearer " + token;
    if (req.method !== "POST" || req.url !== "/check" ||
        supplied.length !== expected.length ||
        !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
      res.writeHead(403).end(); return;
    }
    try {
      assertMutationSession(session);
      await session.beforeWrite();
      res.writeHead(204, { "Cache-Control": "no-store" }).end();
    } catch { res.writeHead(403).end(); }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    descriptor: Object.freeze({ url: "http://127.0.0.1:" + server.address().port + "/check", token, target: session.target, run: session.run, binding: session.binding }),
    close: () => new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
      server.closeAllConnections();
    }),
  };
}
export function assertWorkerDescriptor(descriptor) {
  try {
    const url = new URL(descriptor.url);
    if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" ||
        url.pathname !== "/check" || url.search || url.hash || url.username || url.password ||
        !/^[0-9a-f]{64}$/.test(descriptor.token)) throw new Error();
  } catch { throw new Error("BLOCKED: session.missing"); }
  return descriptor;
}
export function workerFetch(descriptor, request = fetch) {
  assertWorkerDescriptor(descriptor);
  return async (url, init) => {
    let allowed = false;
    try {
      const check = await request(descriptor.url, {
        method: "POST", headers: { authorization: "Bearer " + descriptor.token },
        redirect: "error", signal: AbortSignal.timeout(10000),
      });
      allowed = check.status === 204;
    } catch { /* Dead/revoked broker must prevent even reads using credentials. */ }
    if (!allowed) throw new Error("BLOCKED: session.worker-refused");
    const api = new URL(typeof url === "string" || url instanceof URL ? url : url.url);
    if (api.origin !== `https://${descriptor.target.projectRef}.supabase.co` || api.username || api.password) {
      throw new Error("BLOCKED: session.worker-target");
    }
    return request(url, { ...init, redirect: "error" });
  };
}
