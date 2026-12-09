#!/usr/bin/env node
/**
 * Quarantined operational entry point; unsafe shared-data verification retired.
 * QA-01d: future commerce fixtures must use concreteFixtures.placeOrder(values,
 * stableOrderName) with a durable orderAttemptJournal and jojo_place_order_attempt.
 * Retries reuse the saved intent/key; replay is the same creation receipt.
 *
 * Older-deployment compatibility: REFUSED. Missing keyed RPC must fail closed,
 * never fall back to an unkeyed placement. There is no active legacy runner here.
 * Registration waits for reviewed browser/commerce cleanup and BE-09 contracts.
 * No shared-value restore, real-SKU mutation or existing-account reset.
 */
import { runGate } from "./lib/gate-session.mjs";
await runGate("verify:commerce");
