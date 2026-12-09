import path from "node:path";
import { fileURLToPath } from "node:url";
import loadConfig from "next/dist/server/config.js";
const here=path.dirname(fileURLToPath(import.meta.url));
const production=await loadConfig.default("phase-development-server",path.resolve(here,"../../../.."));
export default { experimental: { externalDir: true },
 images: production.images,
 env: { AP02_FIXTURE_DIR: path.resolve(here,"../fixtures") },
};
