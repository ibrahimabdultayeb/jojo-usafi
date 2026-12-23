// node --require ./docs/qa/REDESIGN-LINK-TAPS/observe-server.cjs node_modules/next/dist/bin/next start ...
// Passive local HTTP timeline. Never log headers, cookies, request bodies or query values.
const http = require("node:http");
const assert = require("node:assert/strict");
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:54321");
const original = http.Server.prototype.emit;
const seen = new WeakSet();
function log(event, socket, ...fields) {
  console.log("WIRE", Date.now(), socket.localPort, socket.remotePort, event, ...fields);
}
http.Server.prototype.emit = function(event, request, response) {
  if (event === "request" && request.socket?.localAddress === "127.0.0.1") {
    const socket = request.socket;
    if (!seen.has(socket)) {
      seen.add(socket);
      const port = socket.remotePort;
      socket.once("close", err => console.log("CLOSE", Date.now(), port, err));
    }
    const path = request.url.split("?")[0];
    if (!path.startsWith("/_next/")) {
      const kind = request.headers.rsc ? request.headers["next-router-prefetch"] ? "prefetch" : "rsc" : "other";
      log("start", socket, path, kind, this.keepAliveTimeout);
      response.once("finish", () => log("finish", socket, path, kind, response.statusCode));
      response.once("close", () => { if (!response.writableFinished) log("abort", socket, path, kind); });
    }
  }
  return original.apply(this, arguments);
};
