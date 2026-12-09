import { readFile } from "node:fs/promises";
import path from "node:path";
import manifest from "../../../fixtures/manifest.json";
export default async function handler(req,res) {
 const fixture=manifest.find(x=>x.name===req.query.file);
 if(!fixture) return res.status(404).end();
 const bytes=await readFile(path.join(process.env.AP02_FIXTURE_DIR,fixture.name));
 res.setHeader("Content-Type","image/"+fixture.format);
 res.setHeader("Cache-Control","public, max-age=3600");
 res.setHeader("Content-Length",bytes.length);
 res.send(bytes);
}
