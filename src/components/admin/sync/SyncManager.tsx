"use client";

import { SyncResults } from "./SyncResults";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, PrimaryAction, SectionTitle, StatTile } from "@/components/admin/ui";
import { Spinner } from "@/components/ui/Spinner";
import { AdminNotice } from "../AdminState";
import { Collapse } from "../motion/Collapse";
import { CountTo } from "../motion/CountTo";
import { useAdminToast } from "../motion/Toast";
import { G2_COPY, Progress } from "../settings/motion-parts";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { Icon } from "@/components/ui/Icon";
import { whenExactly } from "@/lib/admin/format";
import { can, type Role } from "@/lib/admin/permissions";
import { runSyncAction, resolveConflictAction, type SyncActionResult } from "@/lib/sheets/actions";
import type { OpenConflict, SyncOverview } from "@/lib/sheets/status";

/**
 * Catalogue Sync.
 *
 * The screen answers four questions and offers one button, in the same plain
 * language as the rest of the dashboard: is the sheet connected, when did it
 * last run, is anything waiting, and does anything need a decision.
 *
 * It is deliberately NOT a developer console. There is no JSON, no row count of
 * "entities processed", no raw field names and no error stack — what a person
 * gets back is a sentence about their shop.
 */
export function SyncManager({
  overview,
  conflicts,
  role,
  initialSw = false,
}: {
  initialSw?: boolean;
  overview: SyncOverview;
  conflicts: OpenConflict[];
  role: Role;
}) {
  const [sw, setSw] = useState(initialSw);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);
  const [workingKey, setWorkingKey] = useState("");
  const [result, setResult] = useState<SyncActionResult | null>(null);
  // Read here rather than at the point of use: hooks cannot be called inside a
  // conditional, and the value is needed by one tile.
  const lastRunWhen = useShortWhen(overview.lastRun?.at);

  const lastCheckWhen = useShortWhen(overview.lastCheck?.at);
  const maySync = can(role, "catalogue.sync");
  const { toast } = useAdminToast();
  const copy = G2_COPY[sw ? "sw" : "en"];
  // The result card keeps its last content while it folds away for the next run.
  const [shownResult, setShownResult] = useState(result);
  if (result && result !== shownResult) setShownResult(result);

  function run(operation: () => Promise<SyncActionResult>, key: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setWorkingKey(key);
    setResult(null);
    startTransition(async () => {
      let outcome: SyncActionResult;
      try { outcome = await operation(); } catch { outcome = {ok:false,headline:"Could not complete the request. Check your connection and try again.",detail:[]}; }
      inFlight.current = false;
      setResult(outcome);
      // Same sentence as the result card, so the outcome is announced even if the card is offscreen.
      toast({ message: outcome.headline, error: !outcome.ok, retry: outcome.ok ? undefined : () => run(operation, key) });
      router.refresh();
    });
  }

  return (
    <>
      {/* Connection */}
      <Card className="mb-5 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">Google Sheet</p>
            <p className="mt-0.5 text-sm font-medium text-slate-500">
              {overview.connected
                ? `Configured · sheet ${overview.spreadsheetHint}`
                : "Not connected yet."}
            </p>
          </div>
          <Badge tone={overview.connected ? "good" : "warn"}>
            {overview.connected ? "Configured" : "Not connected"}
          </Badge>
        </div>

        {!overview.connected && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
            Jojo Usafi is waiting for the Google settings before it can read the sheet. Nothing is
            broken — the shop, the orders and the product screens all work exactly as they do now.
          </p>
        )}
      </Card>

      {/* The figures */}
      <SectionTitle>Where things stand</SectionTitle>
      <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <CountTile label="Products" value={overview.productCount} sub="In Jojo Usafi" />
        <StatTile label="Last sync" value={lastRunWhen}
          sub={overview.lastRun ? outcomeWord(overview.lastRun.status) : "Not run yet"} />
        <CountTile label="Need a decision" value={overview.openConflicts} sub="Sheet and shop disagree" />
        <CountTile label="Sync issues" value={overview.recentIssues} sub="Rows to fix" />
      </div>

      <Card className="mb-5 p-4">
        <p>Last check · {lastCheckWhen}</p>
        {overview.lastCheck && <p>{overview.lastCheck.status === "failed"
          ? "Check failed. " + (overview.lastCheck.error ?? "") + " Nothing was changed."
          : overview.lastCheck.status === "applied" ? "Check finished. Nothing was changed."
          : outcomeWord(overview.lastCheck.status)}</p>}
        <p>Last successful sync · {overview.lastSuccess ? whenExactly(overview.lastSuccess) : "None recorded"}</p>
      </Card>
      {overview.lastRun?.error && (
        <div className="mb-5"><AdminNotice>
          <p className="font-bold">Last attempted catalogue update failed · {lastRunWhen}</p>
          <p className="mt-1">{overview.lastRun.error}</p>
        </AdminNotice></div>
      )}

      {/* The action */}
      {maySync ? (
        <div className="mb-5 space-y-2.5">
          <PrimaryAction busy={pending && workingKey === "sync"} icon="sparkle" onClick={() => run(() => runSyncAction(false), "sync")} disabled={pending}>
            Sync now
          </PrimaryAction>
          <Button busy={pending && workingKey === "check"} variant="secondary" full disabled={pending} onClick={() => run(() => runSyncAction(true), "check")}>
            Check first, change nothing
          </Button>
        </div>
      ) : (
        <Card className="mb-5 p-4">
          <p className="text-sm font-medium text-slate-500">
            Catalogue syncing is looked after by the Owner and Managers.
          </p>
        </Card>
      )}

      {/* While a sync runs: an honest "working" bar (the sheet gives no percentage). */}
      {maySync && <Collapse open={pending} className="my-0">
        <div className="pb-5" role="status">
          <p className="mb-2 text-xs font-semibold text-slate-500">
            {workingKey === "sync" ? copy.syncing : workingKey === "check" ? copy.checking : copy.resolving}
          </p>
          {pending && <Progress label={workingKey === "sync" ? copy.syncing : workingKey === "check" ? copy.checking : copy.resolving}/>}
        </div>
      </Collapse>}

      {maySync && <SyncResults key={workingKey + String(pending)} result={result} sw={sw} setSw={setSw}/>}

      <Collapse open={!!result} className="my-0">
        {shownResult && <div className="pb-5"><AdminNotice tone={shownResult.ok ? "success" : "error"}>
          <p className="font-bold">
            {shownResult.headline}
          </p>
          {shownResult.detail.length > 0 && (
            <AnimatedList as="ul" className="mt-2 space-y-1">
              {shownResult.detail.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </AnimatedList>
          )}
        </AdminNotice></div>}
      </Collapse>

      {/* Conflicts */}
      {conflicts.length > 0 && (
        <>
          <SectionTitle>Needs a decision</SectionTitle>
          <p className="mb-3 text-sm font-medium text-slate-500">
            The Google Sheet and Jojo Usafi were both changed, so neither was applied. Choose which
            one is right.
          </p>
          {/* A resolved conflict folds away; the rest slide up. */}
          <AnimatedList as="ul" className="mb-5 grid gap-2.5" items={conflicts} getKey={conflict => conflict.id} exit reorder>
            {(conflict) => (
                <Card className="p-4">
                  <p className="font-display text-base font-bold text-slate-900">
                    {conflict.productName}
                  </p>
                  <p className="text-xs font-semibold text-slate-400">
                    {conflict.sku} · {conflict.fieldLabel}
                  </p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <ConflictChoice
                      who="Google Sheet"
                      value={conflict.sheetValue}
                      disabled={pending || !maySync}
                      busy={pending && workingKey === `${conflict.id}:sheet`}
                      onChoose={() => run(() => resolveConflictAction(conflict.id, "sheet", conflict.expectedValue), `${conflict.id}:sheet`)}
                    />
                    <ConflictChoice
                      who="Jojo Usafi"
                      value={conflict.dbValue}
                      disabled={pending || !maySync}
                      busy={pending && workingKey === `${conflict.id}:database`}
                      onChoose={() => run(() => resolveConflictAction(conflict.id, "database", conflict.expectedValue), `${conflict.id}:database`)}
                    />
                  </div>

                  <p className="mt-2 text-[11px] font-medium text-slate-400">
                    Noticed {whenExactly(conflict.detectedAt)}
                  </p>
                </Card>
            )}
          </AnimatedList>
        </>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-medium text-slate-600">
        <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        Stock is never taken from the sheet. What is on the shelf comes from deliveries, stock
        counts and orders, and the sheet is shown the current figure rather than asked for one.
      </p>
    </>
  );
}

/**
 * StatTile's exact markup with a counting number, so a changed figure tweens
 * (CountTo) and a settled tile looks the same as before. Plain `String` keeps
 * the old digits (no thousands separator).
 */
function CountTile({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 font-display text-xl font-black text-slate-900 tabular-nums sm:text-2xl"><CountTo value={value} format={String}/></p>
      <p className="mt-0.5 text-xs font-medium text-slate-500">{sub}</p>
    </Card>
  );
}

/**
 * One side of a disagreement. Neither is preselected and neither is styled as
 * the recommended answer — the whole point is that the shop does not know which
 * is right.
 */
function ConflictChoice({
  who,
  value,
  disabled,
  busy,
  onChoose,
}: {
  who: string;
  value: string;
  disabled: boolean;
  busy: boolean;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChoose}
      disabled={disabled}
      aria-busy={busy}
      className="admin-conflict-choice relative flex min-h-16 flex-col items-start justify-center rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left transition-colors hover:border-brand-400 hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="admin-conflict-content flex flex-col items-start gap-1">
        <span className="text-sm font-bold tracking-wide text-slate-400 uppercase">{who}</span>
        <span className="font-display text-base font-bold text-slate-900">{value}</span>
        <span className="text-sm font-semibold text-brand-700">Use this one</span>
      </span>
      {busy && <span className="admin-button-progress"><Spinner size="medium"/></span>}
    </button>
  );
}

/**
 * When the last run happened, in the reader's own timezone.
 *
 * WHY THIS IS A HOOK AND NOT A FUNCTION
 *
 * This is a client component, so its first render happens on the SERVER — and a
 * server in Virginia formats "14:22" where the same moment in Dar es Salaam is
 * "17:22". React compares the two, finds different text, and throws hydration
 * error #418.
 *
 * It never appeared in development because the server and the browser were the
 * same laptop in the same timezone. It appeared on the first real deployment,
 * at four of the five QA widths, which is exactly the class of defect a staging
 * environment exists to find.
 *
 * So the first render — the one the server also produces — is deliberately
 * timezone-free, and the local time is filled in once the component is running
 * in the browser. One frame of "—" is a fair price for a dashboard that does
 * not throw.
 */
function useShortWhen(iso: string | null | undefined): string {
  const [local, setLocal] = useState<string | null>(null);

  useEffect(() => {
    if (!iso) return setLocal(null);
    const then = new Date(iso);
    if (Number.isNaN(then.getTime())) return setLocal("Unknown");

    const sameDay = new Date().toDateString() === then.toDateString();
    setLocal(
      sameDay
        ? then.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
        : then.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    );
  }, [iso]);

  if (!iso) return "Never";
  return local ?? "—";
}

function outcomeWord(status: string): string {
  if (status === "applied") return "Finished";
  if (status === "failed") return "Did not finish";
  if (status === "in_progress") return "Running";
  return "Waiting";
}
