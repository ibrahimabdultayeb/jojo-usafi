import http from "node:http";
import { gatewayArchive, restoreGatewayArchive } from "./local-db-gateway-files.mjs";
import { localStatusEnvironment, assertLocalEnvironment } from "./local-db-environment.mjs";
Object.assign(process.env, localStatusEnvironment());
assertLocalEnvironment();
// Docker Desktop's Windows port forwarder ignores the bridge default bind option.
// Recreate ONLY this task's published containers with explicit loopback bindings;
// retain all named volumes and configuration. Never remove a volume or other project.
const socketPath = "\\\\.\\pipe\\dockerDesktopLinuxEngine";
function api(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request({ socketPath, method, path, headers: data ? {
      "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data),
    } : {} }, res => {
      let text = "";
      res.on("data", chunk => { text += chunk; });
      res.on("end", () => {
        if (res.statusCode >= 300) return reject(new Error("BLOCKED: local Docker API " + method + " status " + res.statusCode));
        resolve(text ? JSON.parse(text) : null);
      });
    });
    req.on("error", () => reject(new Error("BLOCKED: local Docker named pipe unavailable")));
    req.end(data);
  });
}
for (const role of ["db", "kong", "studio", "inbucket", "analytics"]) {
  const name = "supabase_" + role + "_jojo-usafi";
  const c = await api("GET", "/containers/" + name + "/json");
  if (c.Name !== "/" + name) throw new Error("BLOCKED: container identity");
  const bindings = c.HostConfig.PortBindings;
  if (!bindings || Object.values(bindings).every(list => list.every(p => p.HostIp === "127.0.0.1"))) continue;
  if (c.Mounts.some(m => m.Type === "volume" && !c.HostConfig.Binds?.some(b => b.startsWith(m.Name + ":")) &&
      !c.HostConfig.Mounts?.some(b => b.Source === m.Name))) throw new Error("BLOCKED: unpreserved volume");
  const networks = c.NetworkSettings.Networks;
  if (Object.keys(networks).length !== 1 || !networks["jojo-qa-local"]) throw new Error("BLOCKED: unexpected local network");
  for (const list of Object.values(bindings)) for (const p of list) p.HostIp = "127.0.0.1";
  const config = { ...c.Config, HostConfig: c.HostConfig, NetworkingConfig: { EndpointsConfig: {
    "jojo-qa-local": { Aliases: networks["jojo-qa-local"].Aliases },
  } } };
  const backup = role === "kong" ? gatewayArchive() : null;
  await api("POST", "/containers/" + c.Id + "/stop?t=20");
  await api("DELETE", "/containers/" + c.Id); // v omitted: named volumes retained
  await api("POST", "/containers/create?name=" + name, config);
  if (backup) restoreGatewayArchive(backup);
  await new Promise(resolve => setTimeout(resolve, 2000));
  await api("POST", "/containers/" + name + "/start");
  const after = await api("GET", "/containers/" + name + "/json");
  if (Object.values(after.NetworkSettings.Ports).filter(Boolean).some(list => list.some(p => p.HostIp !== "127.0.0.1"))) {
    throw new Error("BLOCKED: published binding is not loopback");
  }
  console.log("LOCAL loopback binding verified: " + name);
}
