import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Match calls or complete quoted names, not the generated schema's unquoted key.
// Authored QA SQL and dev-only files are guarded too; Markdown prose is exempt.
function containsUnkeyedPlacement(source: string) {
  return /\bjojo_place_order\s*\(|["'`]jojo_place_order["'`]/.test(source);
}
function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error("Guard refuses an unscanned symlink: " + path);
    return entry.isDirectory() ? filesUnder(path) : entry.isFile() ? [path] : [];
  });
}

describe("keyed placement caller guard", () => {
  it("rejects direct calls and quoted RPC names, including comments and SQL", () => {
    const oldName = ["jojo", "place", "order"].join("_");
    for (const example of [
      oldName + "(", oldName + " \n (", 'db.rpc("' + oldName + '", {})',
      "db.rpc('" + oldName + "', {})", "const name = `" + oldName + "`",
      "// forbidden " + oldName + "()", "select public." + oldName + "(null)",
    ]) expect(containsUnkeyedPlacement(example), example).toBe(true);
    expect(containsUnkeyedPlacement('rpc("jojo_place_order_attempt", args)')).toBe(false);
    expect(containsUnkeyedPlacement(oldName + ": { Args: {} }")).toBe(false);
  });
  it("finds no legacy callable name in sources, dev-only files and authored QA SQL", () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const files = ["tests", "scripts", "src", "supabase/dev-only"].flatMap(dir => filesUnder(join(root, dir)))
      .concat(filesUnder(join(root, "docs/qa")).filter(file => /\.sql$/i.test(file)))
      .filter(file => !/\.md$/i.test(file));
    const offenders = files.filter(file => containsUnkeyedPlacement(readFileSync(file, "utf8")));
    expect(offenders.map(file => relative(root, file))).toEqual([]);
  });
});
