#!/usr/bin/env node
/** Read-only local setup report. Never prints environment values or auth files. */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const checks = [];
const add = (name, status, detail) => checks.push({ name, status, detail });
const run = (command, args) => {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    timeout: 5000,
    windowsHide: true,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  return result.status === 0 ? result.stdout.trim() : null;
};

add("Node", Number(process.versions.node.split(".")[0]) >= 20 ? "ready" : "blocked",
  `Detected ${process.versions.node}; project README requires Node 20 or newer.`);
const npm = process.platform === "win32"
  ? run("cmd.exe", ["/d", "/s", "/c", "npm.cmd --version"])
  : run("npm", ["--version"]);
add("npm", npm ? "ready" : "blocked", npm ? `Detected ${npm}.` : "npm is unavailable in this terminal.");

const git = run("git", ["--version"]);
const commit = git && run("git", ["rev-parse", "HEAD"]);
const branch = git && run("git", ["branch", "--show-current"]);
const status = git && run("git", ["status", "--porcelain"]);
const remote = git && run("git", ["remote", "get-url", "origin"]);
const expectedRemote = Boolean(remote && (
  /^https:\/\/(?:[^/@]+@)?github\.com\/ibrahimabdultayeb\/jojo-usafi(?:\.git)?\/?$/i.test(remote)
  || /^git@github\.com:ibrahimabdultayeb\/jojo-usafi(?:\.git)?$/i.test(remote)
));
add("Git checkout", commit ? "ready" : "blocked",
  commit ? `${branch || "detached HEAD"} at ${commit.slice(0, 12)}.` : "No readable Git checkout.");
add("Repository identity", expectedRemote ? "ready" : "attention",
  expectedRemote ? "Origin matches ibrahimabdultayeb/jojo-usafi."
    : "Verify origin locally before fetching or changing branches; its value is not printed.");
add("Working tree", status === "" ? "ready" : "attention",
  status === "" ? "Clean."
    : status === null || status === false ? "Could not inspect status."
      : "Local changes exist; preserve them before any branch/worktree operation.");
add("Dependencies", existsSync(join(root, "node_modules", "next", "package.json")) ? "ready" : "blocked",
  "Check dependencies in this worktree; run npm ci if missing or inconsistent with the lockfile.");
for (const file of ["AGENTS.md", "CLAUDE.md", "brain/BRAIN.md", "brain/STATE.md", "brain/DESIGN.md", "brain/WORKFLOW.md"]) {
  add(file, existsSync(join(root, file)) ? "ready" : "blocked", "Shared project guidance.");
}

// Read only these configuration names. Keep values private and never export them
// to subprocesses. This is a presence check, not a complete dotenv parser.
const names = ["APP_ENV", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY"];
const effective = new Map();
for (const name of names) {
  if (Object.hasOwn(process.env, name)) effective.set(name, process.env[name] ?? "");
}
for (const file of [".env.development.local", ".env.local", ".env.development", ".env"]) {
  const path = join(root, file);
  if (!existsSync(path)) continue;
  try {
    const lines = readFileSync(path, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!match || !names.includes(match[1]) || effective.has(match[1])) continue;
      let value = match[2].trim();
      if (value.startsWith('"') || value.startsWith("'")) {
        const quote = value[0];
        const end = value.indexOf(quote, 1);
        value = end < 0 ? "" : value.slice(1, end);
      } else value = value.split("#")[0].trim();
      effective.set(match[1], value);
    }
  } catch {
    add("Environment file", "attention", `Could not inspect ${file}; no values were printed.`);
  }
}
for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]) {
  add(name, effective.get(name)?.trim() ? "ready" : "blocked",
    effective.get(name)?.trim() ? "Present; validity and service access are not verified."
      : "Missing or empty. Configure the development environment securely.");
}
const appEnvironment = effective.get("APP_ENV")?.trim();
add("Application environment", appEnvironment === "staging" ? "ready"
  : appEnvironment === "production" ? "blocked" : "attention",
  appEnvironment === "staging" ? "Staging configuration declared."
    : appEnvironment === "production" ? "Production configuration detected; do not use it for setup testing."
      : "Confirm APP_ENV=staging for this development checkout.");
let developmentProject = false;
try {
  developmentProject = new URL(effective.get("NEXT_PUBLIC_SUPABASE_URL")).hostname
    === "dyjhacbbedytcstxxjzl.supabase.co";
} catch { /* Missing or invalid; never include the supplied URL in output. */ }
add("Development database target", developmentProject ? "ready" : "blocked",
  developmentProject ? "URL matches the recorded Jojo Usafi development project; connectivity is unverified."
    : "Target is missing, invalid or different from the recorded development project. Verify before running the app.");
const privilegedPresent = Boolean(effective.get("SUPABASE_SERVICE_ROLE_KEY")?.trim());
add("Privileged maintenance configuration", "info",
  privilegedPresent ? "Server-only key is present. Setup does not use it."
    : "Server-only key is absent. Needed only for tasks requiring privileged maintenance/sync.");
for (const name of ["OPENAI_API_KEY", "ANTHROPIC_API_KEY"]) {
  add(name, effective.get(name)?.trim() ? "attention" : "info",
    effective.get(name)?.trim()
      ? "An API key variable is present. Check the agent's selected billing route; do not print or remove the key."
      : "Not found in the inspected environment. This does not verify the agent's subscription login.");
}
add("Granular account and preview verification", "pending",
  "On the user's PC, verify Claude and Codex in Settings → AI accounts, check selected roles, and open the running preview.");

console.log(JSON.stringify({
  purpose: "Local setup readiness only; no network calls, mutations or secret values.",
  root,
  checks,
  blockers: checks.filter(check => check.status === "blocked").length,
  limitations: "No app tests, account authentication, database connectivity or deployment checks were run.",
}, null, 2));
process.exitCode = checks.some(check => check.status === "blocked") ? 1 : 0;
