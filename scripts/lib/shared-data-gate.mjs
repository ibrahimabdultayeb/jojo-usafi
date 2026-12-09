import { assertGateReady } from "./gate-policy.mjs";
// Do not import legacy runners: some write at module evaluation time.
try {
  assertGateReady(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
