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
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { whenExactly } from "@/lib/admin/format";
import { can, type Role } from "@/lib/admin/permissions";
import { runSyncAction, resolveConflictAction, type SyncActionResult } from "@/lib/sheets/actions";
import type { OpenConflict, SyncOverview } from "@/lib/sheets/status";
import { useAdminCopy, useAdminLocale } from "@/components/admin/AdminLocale";
import { fill } from "@/lib/i18n";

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
  const dict = useAdminCopy();
  const t = dict.admin.sync;
  const locale = useAdminLocale();
  // Read here rather than at the point of use: hooks cannot be called inside a
  // conditional, and the value is needed by one tile.
  const lastRunWhen = useShortWhen(overview.lastRun?.at);

  const lastCheckWhen = useShortWhen(overview.lastCheck?.at);
  const outcomeWord = (status: string) => status === "applied" ? t.finished : status === "failed" ? t.notFinished
    : status === "in_progress" ? t.running : t.waitingRun;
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
      try { outcome = await operation(); } catch { outcome = {ok:false,headline:t.offline,detail:[]}; }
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
            <p className="text-sm font-medium text-slate-900">Google Sheet</p>
            <p className="mt-0.5 text-sm font-normal text-slate-500">
              {overview.connected
                ? fill(t.configured, { hint: overview.spreadsheetHint ?? "" })
                : t.notConnectedYet}
            </p>
          </div>
          <Badge tone={overview.connected ? "good" : "warn"}>
            {overview.connected ? t.configuredBadge : dict.adminOverview.operations.offline}
          </Badge>
        </div>

        {!overview.connected && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-900">
            {t.waiting}
          </p>
        )}
      </Card>

      {/* The figures */}
      <SectionTitle>{t.stand}</SectionTitle>
      <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <CountTile label={dict.journey.products} value={overview.productCount} sub={t.inShop} />
        <StatTile label={t.lastSync} value={lastRunWhen}
          sub={overview.lastRun ? outcomeWord(overview.lastRun.status) : t.notRun} />
        <CountTile label={t.decision} value={overview.openConflicts} sub={t.disagree} />
        <CountTile label={t.issues} value={overview.recentIssues} sub={t.rowsToFix} />
      </div>

      <Card className="mb-5 p-4">
        <p>{fill(t.lastCheck, { when: lastCheckWhen })}</p>
        {overview.lastCheck && <p>{overview.lastCheck.status === "failed"
          ? fill(t.checkFailed, { error: overview.lastCheck.error ?? "" })
          : overview.lastCheck.status === "applied" ? t.checkDone
          : outcomeWord(overview.lastCheck.status)}</p>}
        <p>{fill(t.lastSuccess, { when: overview.lastSuccess ? whenExactly(overview.lastSuccess, locale) : t.noneRecorded })}</p>
      </Card>
      {overview.lastRun?.error && (
        <div className="mb-5"><AdminNotice>
          <p className="font-medium">{fill(t.lastFailed, { when: lastRunWhen })}</p>
          <p className="mt-1">{overview.lastRun.error}</p>
        </AdminNotice></div>
      )}

      {/* The action */}
      {maySync ? (
        <div className="mb-5 space-y-2.5">
          <PrimaryAction busy={pending && workingKey === "sync"} icon="catalogueSync" onClick={() => run(() => runSyncAction(false), "sync")} disabled={pending}>
            {t.syncNow}
          </PrimaryAction>
          <Button busy={pending && workingKey === "check"} variant="secondary" full disabled={pending} onClick={() => run(() => runSyncAction(true), "check")}>
            {t.checkFirst}
          </Button>
        </div>
      ) : (
        <Card className="mb-5 p-4">
          <p className="text-sm font-normal text-slate-500">
            {t.ownersOnly}
          </p>
        </Card>
      )}

      {/* While a sync runs: an honest "working" bar (the sheet gives no percentage). */}
      {maySync && <Collapse open={pending} className="my-0">
        <div className="pb-5" role="status">
          <p className="mb-2 text-xs font-medium text-slate-500">
            {workingKey === "sync" ? copy.syncing : workingKey === "check" ? copy.checking : copy.resolving}
          </p>
          {pending && <Progress label={workingKey === "sync" ? copy.syncing : workingKey === "check" ? copy.checking : copy.resolving}/>}
        </div>
      </Collapse>}

      {maySync && <SyncResults key={workingKey + String(pending)} result={result} sw={sw} setSw={setSw}/>}

      <Collapse open={!!result} className="my-0">
        {shownResult && <div className="pb-5"><AdminNotice tone={shownResult.ok ? "success" : "error"}>
          <p className="font-medium">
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
          <SectionTitle>{t.needsDecision}</SectionTitle>
          <p className="mb-3 text-sm font-normal text-slate-500">
            {t.conflictBody}
          </p>
          {/* A resolved conflict folds away; the rest slide up. */}
          <AnimatedRows as="ul" className="mb-5 grid gap-2.5" items={conflicts} getKey={conflict => conflict.id} exit reorder>
            {(conflict) => (
                <Card className="p-4">
                  <p className="text-base font-medium text-slate-900">
                    {conflict.productName}
                  </p>
                  <p className="text-xs font-medium text-slate-400">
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
                    {fill(t.noticed, { when: whenExactly(conflict.detectedAt, locale) })}
                  </p>
                </Card>
            )}
          </AnimatedRows>
        </>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-normal text-slate-600">
        <AdminIcon name="info" className="mt-0.5 shrink-0 text-slate-400" size={16} />
        {t.stockNote}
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
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-[-0.01em] text-slate-900 tabular-nums sm:text-2xl"><CountTo value={value} format={String}/></p>
      <p className="mt-0.5 text-xs font-normal text-slate-500">{sub}</p>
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
  const useThis = useAdminCopy().admin.sync.useThis;
  return (
    <button
      type="button"
      onClick={onChoose}
      disabled={disabled}
      aria-busy={busy}
      className="admin-conflict-choice relative flex min-h-16 flex-col items-start justify-center rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left transition-colors hover:border-brand-400 hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="admin-conflict-content flex flex-col items-start gap-1">
        <span className="text-sm font-medium tracking-wide text-slate-400 uppercase">{who}</span>
        <span className="text-base font-medium text-slate-900">{value}</span>
        <span className="text-sm font-medium text-brand-700">{useThis}</span>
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
  const locale = useAdminLocale();
  const common = useAdminCopy().admin.common;

  useEffect(() => {
    if (!iso) return setLocal(null);
    const then = new Date(iso);
    if (Number.isNaN(then.getTime())) return setLocal(common.unknown);

    const sameDay = new Date().toDateString() === then.toDateString();
    const tag = locale === "sw" ? "sw-TZ" : "en-GB";
    setLocal(
      sameDay
        ? then.toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit" })
        : then.toLocaleDateString(tag, { day: "numeric", month: "short" }),
    );
  }, [iso, locale, common]);

  if (!iso) return common.never;
  return local ?? "—";
}
