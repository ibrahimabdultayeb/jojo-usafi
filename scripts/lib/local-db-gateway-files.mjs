import { execFileSync } from "node:child_process";
import { assertLocalEnvironment } from "./local-db-environment.mjs";

// Preserve the gateway's writable configuration through Windows Docker copies.
export function gatewayArchive() {
  assertLocalEnvironment();
  const tar = execFileSync("docker", ["cp", "supabase_kong_jojo-usafi:/home/kong/.", "-"], { maxBuffer: 16 * 1024 * 1024 });
  for (let offset = 0; offset + 512 <= tar.length; ) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every(byte => byte === 0)) break;
    const size = parseInt(header.toString("ascii", 124, 136).replace(/\0/g, "").trim(), 8) || 0;
    // Verified from the installed Kong image: uid 100, gid 65533.
    header.write("0000144\0", 108, 8, "ascii");
    header.write("0177775\0", 116, 8, "ascii");
    header.fill(32, 148, 156);
    const sum = header.reduce((total, byte) => total + byte, 0);
    header.write(sum.toString(8).padStart(6, "0") + "\0 ", 148, 8, "ascii");
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return tar;
}
export function restoreGatewayArchive(tar) {
  assertLocalEnvironment();
  execFileSync("docker", ["cp", "-a", "-", "supabase_kong_jojo-usafi:/home/kong"], { input: tar, stdio: ["pipe", "pipe", "pipe"] });
}
