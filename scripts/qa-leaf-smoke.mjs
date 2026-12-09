#!/usr/bin/env node
// Reserved first-run entry. Remains quarantined: no live adapter is registered.
// Future scope is receipt-backed unchanged leaf fixtures ONLY, never orders.
import { runGate } from "./lib/gate-session.mjs";
await runGate("qa:leaf-smoke");
