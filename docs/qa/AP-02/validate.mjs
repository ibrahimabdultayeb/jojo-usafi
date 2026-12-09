import { readFile } from "node:fs/promises";
import { inspectImage } from "../../../src/lib/admin/media.ts";
const manifest=JSON.parse(await readFile("docs/qa/AP-02/fixtures/manifest.json","utf8"));
for(const f of manifest) console.log(f.name,inspectImage(await readFile("docs/qa/AP-02/fixtures/"+f.name)));
