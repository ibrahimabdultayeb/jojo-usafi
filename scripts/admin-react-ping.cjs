// Temporary compatibility fix for https://github.com/facebook/react/issues/37830.
// Next 15.5.25 bundles its own React DOM for App Router. Only transform the
// production client copy at build time. Remove once the bundled scheduler
// retains synchronous render-phase pings, then rerun ADM-NAV-STALL.
module.exports = function retainAdminPing(source) {
  const start = source.indexOf("function pingSuspendedRoot(root, wakeable, pingedLanes) {");
  const end = source.indexOf("function retryTimedOutBoundary(", start);
  const original = "0 === (executionContext & 2) && prepareFreshStack(root, 0)";
  const handler = source.slice(start, end);
  if (start < 0 || end < 0 || handler.split(original).length !== 2 ||
      !handler.includes("workInProgressRootPingedLanes |= pingedLanes")) {
    throw new Error("React scheduler changed. Review scripts/admin-react-ping.cjs against ADM-NAV-STALL.");
  }

  // Within RenderContext (2) React cannot restart the stack. Preserve the
  // wakeup in the same lane mask used by the adjacent normal retry branch.
  // Otherwise markRootSuspended clears the only ping for this Flight chunk.
  const replacement = `(0 === (executionContext & 2)
    ? prepareFreshStack(root, 0)
    : document.body?.classList.contains("admin-root") &&
      (workInProgressRootPingedLanes |= pingedLanes))`;
  return source.slice(0, start) + handler.replace(original, replacement) + source.slice(end);
};
