// Private AL2C stack only. Same approach as scripts/lib/local-db-bind.mjs: Docker Desktop on
// Windows ignores the bridge's default bind option, so recreate ONLY this project's published
// database and gateway containers with explicit 127.0.0.1 bindings. Named volumes are kept and
// the gateway's writable files are copied back. Never touches another project.
import http from "node:http";
import { execFileSync } from "node:child_process";

const project = "jojo-al2c-a108f3";
const network = "jojo-al2c-a108f3";
const socketPath = "\\\\.\\pipe\\dockerDesktopLinuxEngine";
function api(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request({ socketPath, method, path, headers: data ? {
      "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data),
    } : {} }, res => {
      let text = "";
      res.on("data", chunk => { text += chunk; });
      res.on("end", () => res.statusCode >= 300 ? reject(Error(method + " " + path + " " + res.statusCode))
        : resolve(text ? JSON.parse(text) : null));
    });
    req.on("error", reject);
    req.end(data);
  });
}
function gatewayArchive(name) {
  const tar = execFileSync("docker", ["cp", name + ":/home/kong/.", "-"], { maxBuffer: 16 * 1024 * 1024 });
  for (let offset = 0; offset + 512 <= tar.length; ) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every(byte => byte === 0)) break;
    const size = parseInt(header.toString("ascii", 124, 136).replace(/\0/g, "").trim(), 8) || 0;
    header.write("0000144\0", 108, 8, "ascii");
    header.write("0177775\0", 116, 8, "ascii");
    header.fill(32, 148, 156);
    const sum = header.reduce((total, byte) => total + byte, 0);
    header.write(sum.toString(8).padStart(6, "0") + "\0 ", 148, 8, "ascii");
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return tar;
}
for (const role of ["db", "kong"]) {
  const name = "supabase_" + role + "_" + project;
  const c = await api("GET", "/containers/" + name + "/json");
  if (c.Name !== "/" + name) throw Error("container identity");
  const bindings = c.HostConfig.PortBindings;
  if (!bindings || Object.values(bindings).every(list => list.every(p => p.HostIp === "127.0.0.1"))) {
    console.log("already loopback: " + name);
    continue;
  }
  if (c.Mounts.some(m => m.Type === "volume" && !c.HostConfig.Binds?.some(b => b.startsWith(m.Name + ":")) &&
      !c.HostConfig.Mounts?.some(b => b.Source === m.Name))) throw Error("unpreserved volume");
  const networks = c.NetworkSettings.Networks;
  if (Object.keys(networks).length !== 1 || !networks[network]) throw Error("unexpected network");
  for (const list of Object.values(bindings)) for (const p of list) p.HostIp = "127.0.0.1";
  const config = { ...c.Config, HostConfig: c.HostConfig, NetworkingConfig: { EndpointsConfig: {
    [network]: { Aliases: networks[network].Aliases },
  } } };
  const backup = role === "kong" ? gatewayArchive(name) : null;
  await api("POST", "/containers/" + c.Id + "/stop?t=20");
  await api("DELETE", "/containers/" + c.Id);
  await api("POST", "/containers/create?name=" + name, config);
  if (backup) execFileSync("docker", ["cp", "-a", "-", name + ":/home/kong"], { input: backup, stdio: ["pipe", "pipe", "pipe"] });
  await new Promise(resolve => setTimeout(resolve, 2000));
  await api("POST", "/containers/" + name + "/start");
  const after = await api("GET", "/containers/" + name + "/json");
  if (Object.values(after.NetworkSettings.Ports).filter(Boolean).some(list => list.some(p => p.HostIp !== "127.0.0.1"))) {
    throw Error("published binding is not loopback: " + name);
  }
  console.log("loopback binding verified: " + name);
}
