import { execFileSync } from "node:child_process";
import { assertLocalEnvironment, assertLoopback, localStatusEnvironment } from "./local-db-environment.mjs";
export function localSql(sql) {
  assertLocalEnvironment();
  const env = localStatusEnvironment();
  const db = assertLoopback(env.DATABASE_URL, ["postgres:", "postgresql:"]);
  const container = "supabase_db_jojo-usafi";
  const ports = JSON.parse(execFileSync("docker", ["inspect", "--format", "{{json .NetworkSettings.Ports}}", container],
    { env, encoding: "utf8" }));
  if (!ports["5432/tcp"]?.some(p => p.HostPort === db.port)) throw new Error("BLOCKED: local container port mismatch");
  // Fixed local container and Unix socket, never a remote psql connection.
  return execFileSync("docker", ["exec", "-i", container, "psql", "-X", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", db.pathname.slice(1)],
    { env, input: sql, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
}
