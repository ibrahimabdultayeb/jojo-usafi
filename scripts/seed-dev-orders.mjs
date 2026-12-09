#!/usr/bin/env node
/**
 * Quarantined operational entry point; the unsafe real-SKU seed was retired.
 * QA-01d: future run-owned orders must use concreteFixtures.placeOrder(values,
 * stableOrderName) with a durable orderAttemptJournal, backed exclusively by
 * jojo_place_order_attempt. The journal is persisted BEFORE placement.
 *
 * Older-deployment compatibility: REFUSED. No keyless fallback, including when
 * the keyed RPC is missing. This stub does not promise older-server support.
 * Registration waits for the reviewed run-owned seed lifecycle and BE-09.
 * No shared-value restore, password output or phone-based cleanup.
 */
import { runGate } from "./lib/gate-session.mjs";
await runGate("dev:orders");
