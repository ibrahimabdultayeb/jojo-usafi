#!/usr/bin/env node
/**
 * Shared-data entry point. The unsafe legacy implementation was retired.
 * No shared-value restoration, real-SKU selection, password printing or
 * phone-based cleanup remains here. See docs/qa/QA-01/README.md.
 */
import { runGate } from "./lib/gate-session.mjs";
await runGate("verify:password-link");
