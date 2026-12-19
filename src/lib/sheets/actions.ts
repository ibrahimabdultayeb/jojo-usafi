"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { authorize } from "@/lib/admin/authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import { readBreakdown, type Breakdown } from "./breakdown";
import { ENTITY_TABLE, runCatalogueSync, type RunReport } from "./run";

/**
 * The two things a person can do to the catalogue sync, as authorised server
 * actions.
 *
 * Both go through `authorize("catalogue.sync")` first, which is Owner and
 * Manager only — an Order staff account is refused here and, independently,
 * refused by Row Level Security if it somehow reached the tables.
 */

export interface SyncActionResult {
  readonly breakdown?: RunReport["breakdown"];
  readonly ok: boolean;
  readonly headline: string;
  readonly detail: string[];
}

const refuse = (message: string): SyncActionResult => ({ ok: false, headline: message, detail: [] });

function afterSync(): void {
  // A synced price change must reach the shop as fast as a dashboard one does.
  revalidateTag("catalogue");
  revalidatePath("/admin/more/catalogue-sync");
  revalidatePath("/admin/products");
  revalidatePath("/admin", "layout");
}

export async function runSyncAction(dryRun: boolean): Promise<SyncActionResult> {
  const auth = await authorize("catalogue.sync");
  if (!auth.ok) return refuse(auth.message);

  let report: RunReport;
  try {
    report = await runCatalogueSync({ dryRun, requestedBy: auth.staff.adminId });
  } catch {
    if (!dryRun) afterSync();
    // A sync that throws must never look like a shop that is broken. The
    // storefront, checkout and every admin operation are untouched by this
    // failing — none of them import the sync at all.
    return {
      ok: false,
      headline: dryRun ? "The check could not finish." : "The sync could not finish.",
      detail: [dryRun
        ? "The check did not finish. No catalogue changes were requested."
        : "Some changes may already have been saved. Review the products and sync history before retrying."],
    };
  }

  if (!dryRun) afterSync();

  return { ok: report.ok, headline: report.headline, detail: report.detail, breakdown: report.breakdown };
}

export type ConflictSide = "sheet" | "database";

/**
 * Settle one disagreement.
 *
 * There is no default and no "newest wins": a person picks a side, the chosen
 * value is written to the database, the conflict is closed with their name on
 * it, and the next sync carries the decision back to the sheet.
 */
export async function resolveConflictAction(
  conflictId: string,
  side: ConflictSide,
  expectedValue: Json,
): Promise<SyncActionResult> {
  const auth = await authorize("catalogue.sync");
  if (!auth.ok) return refuse(auth.message);
  if (side !== "sheet" && side !== "database") return refuse("Choose the sheet or Jojo Usafi value.");

  try {
    const db = await getServerSupabase();
    const { error } = await db.rpc("jojo_resolve_sheet_conflict", {
      p_conflict_id: conflictId,
      p_choice: side,
      p_expected_value: expectedValue,
    });
    if (error) {
      const messages: Record<string, string> = {
        SC001: "You no longer have permission to settle catalogue disagreements.",
        SC002: "Somebody has already settled this one. Refresh to see their decision.",
        SC003: "The shop value has changed. Refresh and review it before choosing again.",
        SC004: "This field cannot be settled automatically. Ask the Owner to review it.",
        SC005: "That choice or Sheet value is not valid. Review it before retrying.",
        SC006: "The sync agreement is missing. Ask the Owner to review before running sync again.",
        SC007: "That disagreement or product is no longer there. Refresh to review.",
        P0002: "The Sheet names an unknown brand or category. Correct it before retrying.",
        P0003: "The Sheet name matches more than one brand or category. Ask the Owner to review.",
        "23514": "The Sheet value does not meet the catalogue rules. Review it before retrying.",
        "22P02": "The Sheet value has the wrong format. Review it before retrying.",
      };
      afterSync();
      return refuse(messages[error.code] ?? "The decision could not be confirmed. Refresh and review before retrying.");
    }
  } catch {
    afterSync();
    // A lost response is not proof of rollback. Never retry automatically.
    return refuse("The decision could not be confirmed. Refresh and review before retrying.");
  }
  afterSync();
  return {
    ok: true,
    headline: "Catalogue disagreement settled.",
    detail: [side === "sheet"
      ? "The Google Sheet's value is now the one Jojo Usafi uses."
      : "Jojo Usafi keeps its value. The sheet is updated on the next sync."],
  };
}

// History is read on demand through the caller's RLS session. Fetch one snapshot,
// never the entire catalogue history or diagnostics from unrelated jobs.
export type HistoryEntry = { id: string; at: string; failed: boolean; breakdown: Breakdown };
export async function syncHistoryAction(index: number): Promise<{ entry: HistoryEntry | null; total: number }> {
  const auth = await authorize("catalogue.sync");
  if (!auth.ok || !Number.isSafeInteger(index) || index < 0) throw new Error("History unavailable.");
  const db = await getServerSupabase();
  const { data, error, count } = await db.from("sync_jobs")
    .select("id, created_at, status, error_detail", { count: "exact" })
    .eq("entity_table", ENTITY_TABLE)
    .eq("error_detail->breakdown->>version", "1")
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(index, index);
  if (error || !data || count === null) throw new Error("Could not load sync history.");
  const row = data[0];
  if (!row && count === 0) return { entry: null, total: 0 };
  const breakdown = readBreakdown(row?.error_detail);
  if (!row || !breakdown) throw new Error("Invalid sync snapshot.");
  return { entry: { id: row.id, at: row.created_at, failed: row.status === "failed", breakdown }, total: count };
}
