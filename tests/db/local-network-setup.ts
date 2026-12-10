import { assertLocalEnvironment, localFetch } from "../../scripts/lib/local-db-environment.mjs";
assertLocalEnvironment();
globalThis.fetch = localFetch() as typeof fetch;
