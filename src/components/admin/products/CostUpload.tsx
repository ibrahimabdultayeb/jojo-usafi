"use client";

import { useState, useTransition } from "react";
import { Appear } from "../motion/Appear";
import { Collapse } from "../motion/Collapse";
import { CountTo } from "../motion/CountTo";
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import { useAdminToast } from "../motion/Toast";
import styles from "./productEditor.module.css";
import { Button, Card } from "../ui";
import { appendCosts } from "@/lib/admin/cost-actions";
import { costTemplate, maxFileBytes, previewCosts } from "@/lib/admin/cost-csv";
import type { CostChange, CostProduct, CostResult } from "@/lib/admin/cost-prices";
import { formatTsh } from "@/lib/admin/format";
import { fill, getDictionary, type Locale } from "@/lib/i18n";

type Preview = ReturnType<typeof previewCosts>;

// Line, current cost, proposed cost and difference.
const numericColumn = (index: number) => index === 0 || (index >= 2 && index <= 4);

export function CostUpload({ products, locale }: { products: CostProduct[]; locale: Locale }) {
  const t = getDictionary(locale).adminCosts;
  const { toast } = useAdminToast();
  const [rows, setRows] = useState<Preview>([]);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  const [results, setResults] = useState<Map<number, CostResult>>();
  const [busy, start] = useTransition();
  const columns = [t.row, "SKU", t.current, t.amount, t.difference, t.note, t.result];
  const valid = rows.filter(row => row.status === "ready");
  const saved = Array.from(results?.values() ?? []).filter(value => value === "saved").length;

  const issues = rows.filter(row =>
    !["ready", "unchanged", "saved"].includes(results?.get(row.line) ?? row.status)).length;
  const complete = saved === valid.length;

  function download() {
    const url = URL.createObjectURL(new Blob([costTemplate(products)], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "jojo-cost-prices.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function read(file: File) {
    setRows([]);
    setResults(undefined);
    setProblem("");
    if (file.size > maxFileBytes) return setProblem(t.large);
    setReading(true);
    try {
      setRows(previewCosts(await file.text(), products));
    } catch {
      setProblem(t.badFile);
    } finally {
      setReading(false);
    }
  }

  function apply() {
    if (!valid.length || results || busy) return;
    start(async () => {
      const payload: CostChange[] = valid.map(({ sku, cost, note, current }) => ({ sku, cost: cost!, note, current }));
      const outcome = await appendCosts(payload).catch(() => []);
      const count = outcome.filter(status => status === "saved").length;
      const error = count !== valid.length;
      toast({ message: error ? t.issue + " " + (valid.length - count) : t.saved + " " + count, error });
      setResults(new Map(valid.map((row, index) => [row.line, outcome[index] ?? "uncertain"])));
    });
  }

  if (!products.length) return <p role="status">{t.empty}</p>;
  return <section lang={locale} className="relative space-y-5">
    <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
      <label className="min-w-0 flex-1 basis-80 font-medium">{t.file}
        <span className="mt-1 block text-sm font-medium text-(--admin-muted)">{t.format}</span>
        <input type="file" accept=".csv,text/csv" disabled={reading || busy}
          className="mt-4 block w-full text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:bg-(--admin-selected) file:px-4 file:text-(--admin-blue)"
          onChange={event => { const file = event.target.files?.[0]; if (file) void read(file); }} />
      </label>
      <Button variant="secondary" onClick={download} disabled={busy}>{t.download}</Button>
    </Card>
    <Appear show={reading} from="none" className={styles.reading}><p role="status">{t.loading}</p></Appear>
    <Appear show={!!problem} from="none"><p role="alert" className="text-(--admin-bad)">{problem}</p></Appear>
    <Collapse open={rows.length > 0} className={styles.preview}>
      {rows.length > 0 && <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div role="status">
            <h2 className="text-lg font-semibold">{results ? t.results : t.preview}</h2>
            <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold tabular-nums">
              <span className="text-(--admin-good)">{results ? t.saved : t.ready} <CountTo key={results ? "saved" : "ready"} value={results ? saved : valid.length} /></span>
              <span>{t.skip} <CountTo value={rows.length - valid.length} /></span>
              <span className="text-(--admin-warn)">{t.issue} <CountTo value={issues} /></span>
            </div>
          </div>
          <Button variant={results ? "secondary" : "primary"} busy={busy} disabled={!results && !valid.length}
            state={!results ? "idle" : complete ? "done" : "failed"}
            onClick={results ? () => window.location.reload() : apply}>
            {results ? t.retry : fill(t.apply, { count: valid.length })}
          </Button>
        </div>
        <div data-list-viewport="" className="max-h-[60vh] overflow-auto" tabIndex={0} role="region" aria-label={t.preview}>
          <table className="w-full text-left text-sm tabular-nums max-md:block">
            <thead className="sticky top-0 max-md:sr-only bg-(--admin-raised) text-(--admin-secondary)">
              <tr>{columns.map((label, index) =>
                <th key={label} className={"px-4 py-3 whitespace-nowrap" + (numericColumn(index) ? " text-right" : "")}>{label}</th>)}</tr>
            </thead>
            <AnimatedRows as="tbody" fade="parent" className="max-md:block" items={rows} getKey={row => row.line}
              rowClassName={() => "border-t border-(--admin-line) align-top max-md:block max-md:py-3"}>
              {row => {
                const status = results?.get(row.line) ?? row.status;
                const delta = row.current !== null && row.cost !== null ? row.cost - row.current : null;
                const tone = status === "saved" || status === "ready" ? "text-(--admin-good)"
                  : status === "unchanged" ? "text-(--admin-muted)" : "text-(--admin-warn)";
                const cells = [
                  row.line, row.sku || "\u2014",
                  row.current === null ? row.status === "unknown" ? "\u2014" : t.notSet : formatTsh(row.current),
                  row.cost === null ? row.input || "\u2014" : formatTsh(row.cost),
                  delta === null ? "\u2014" : (delta > 0 ? "+" : "") + formatTsh(delta),
                  row.note, status === "invalid" ? t.invalidRow : t[status],
                ];
                return cells.map((value, index) => {
                  const Cell = index === 1 ? "th" : "td";
                  const style = index === 6 ? "min-w-36 font-medium " + tone
                    : index === 5 ? "md:max-w-64 whitespace-pre-wrap" : numericColumn(index) ? "md:min-w-16 md:text-right" : "md:min-w-16";
                  return <Cell key={columns[index]} scope={index === 1 ? "row" : undefined}
                    className={"px-4 py-1 wrap-anywhere max-md:flex max-md:justify-between max-md:gap-4 md:py-3 " + style}>
                    <span aria-hidden className="shrink-0 text-(--admin-muted) md:hidden">{columns[index]}</span>
                    <span key={index === 6 ? status : index} className={index === 6 ? styles.cellState : "max-md:text-right"}>{value || (value === 0 ? 0 : "\u2014")}</span>
                  </Cell>;
                });
              }}
            </AnimatedRows>
          </table>
        </div>
      </Card>}
    </Collapse>
  </section>;
}
