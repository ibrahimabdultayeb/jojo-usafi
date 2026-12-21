"use client";

import { AnimatedList } from "@/components/ui/AnimatedList";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import type { Breakdown, ColumnSummary } from "@/lib/sheets/breakdown";
import styles from "./breakdown.module.css";

const numericColumn = (header: string) => /^(PRICE TZS|OFFER PRICE TZS|SYSTEM AVAILABLE STOCK)$/.test(header);

function cell(value: string, header: string, sw: boolean) {
  if (value === "") return <em>{sw ? "Tupu" : "Blank"}</em>;
  if (numericColumn(header) && /^\d+$/.test(value)) {
    return Number(value).toLocaleString("en-TZ");
  }
  return value;
}

function Column({ column, sw }: { column: ColumnSummary; sw: boolean }) {
  const { header, examples, count } = column;
  const label = <>
    <span>{header}</span>
    <b>{sw ? (count === 1 ? "Safu 1" : "Safu " + count) : count + (count === 1 ? " row" : " rows")}</b>
  </>;
  if (!count) return <div className={styles.zero}>{label}</div>;
  return (
    <details className={styles.column}>
      <summary>{label}</summary>
      {count > examples.length && <p>{sw ? "Mifano 20 ya kwanza" : "First 20 examples"}</p>}
      <AnimatedList as="ul" className={styles.examples} fade="self" label={header}>
        {examples.map(example => (
          <li key={example.sku} data-numeric={numericColumn(header) || undefined}>
            <strong>{example.sku}</strong>
            <span><span className="sr-only">{sw ? "Awali" : "Before"} </span>{cell(example.before, header, sw)}</span>
            <span><AdminIcon name="arrowRight" size={16} /></span>
            <span><span className="sr-only">{sw ? "Sasa" : "After"} </span>{cell(example.after, header, sw)}</span>
          </li>
        ))}
      </AnimatedList>
    </details>
  );
}

function Group({ title, columns, sw }: { title: string; columns: ColumnSummary[]; sw: boolean }) {
  const shown = columns.filter(c => c.count || c.header === "PRICE TZS" || c.header === "SYSTEM AVAILABLE STOCK");
  const rest = columns.filter(c => !shown.includes(c));
  return (
    <section>
      <h4>{title}</h4>
      <AnimatedList as="ul" label={title}>
        {shown.map(c => <li key={c.header}><Column column={c} sw={sw}/></li>)}
      </AnimatedList>
      {!!rest.length && (
        <details className={styles.more}>
          <summary>{sw ? "Safu wima nyingine zenye sifuri" : "Other columns with zero rows"} ({rest.length})</summary>
          <AnimatedList as="ul">
            {rest.map(c => <li key={c.header}><Column column={c} sw={sw}/></li>)}
          </AnimatedList>
        </details>
      )}
    </section>
  );
}

export function BreakdownPanel({ data, sw, failed = false }: {
  data: Breakdown; sw: boolean; failed?: boolean;
}) {
  const { dryRun, incoming, outgoing, reports, stock } = data;
  const descriptions = outgoing.find(c => c.header === "DESCRIPTION")?.count ?? 0;
  const number = descriptions + (descriptions === 1 ? " product" : " products");
  return (
    <div lang={sw ? "sw" : "en"} className={styles.panel}>
      <h3>{dryRun
        ? sw ? "Matokeo ya ukaguzi · Hakuna kilichobadilishwa" : "Check results · Nothing changed"
        : sw ? "Mabadiliko yaliyothibitishwa" : "Confirmed changes"}</h3>
      {failed && <p className={styles.notice}>{sw ? "Usawazishaji haukukamilika. Haya ni mabadiliko yaliyothibitishwa tu." : "Sync incomplete. Only confirmed writes are listed."}</p>}
      <p>{sw ? "Gusa jina la safu wima kuona mifano ya thamani za awali na mpya. Bidhaa moja inaweza kuhesabiwa katika safu wima zaidi ya moja."
        : "Expand a column to compare values. The same product can appear in several columns."}</p>
      {stock !== "allow" && (
        <p className={styles.notice}>
          {stock === "demo"
            ? sw ? "Takwimu za majaribio zipo. Idadi ya bidhaa haitanakiliwa kwenye Google Sheets."
              : "Stock not written to the Sheet while demo data is loaded."
            : sw ? "Imeshindikana kuthibitisha kama kuna data za majaribio. Idadi ya bidhaa haijatumwa."
              : "Could not verify demo status. Stock was excluded to protect the Sheet."}
          {" "}{sw ? "Thamani zilizopo kwenye SYSTEM AVAILABLE STOCK zitabaki vilevile." : "Existing SYSTEM AVAILABLE STOCK values stay unchanged."}
        </p>
      )}
      {descriptions > 0 && <p className={styles.description}>{sw
        ? dryRun ? "Maelezo ya bidhaa " + descriptions + " kutoka tovutini yatanakiliwa kwenye safu wima ya DESCRIPTION ukisawazisha."
          : "Maelezo ya bidhaa " + descriptions + " yamenakiliwa kutoka tovutini hadi kwenye safu wima ya DESCRIPTION."
        : "Website description " + (dryRun ? "would be copied" : "was copied") + " into the Sheet’s DESCRIPTION column for " + number + "."}</p>}
      <Group sw={sw} columns={incoming} title={sw
        ? dryRun ? "Google Sheets → Duka · Mabadiliko yanayopendekezwa" : "Google Sheets → Duka · Mabadiliko yaliyohifadhiwa"
        : dryRun ? "Sheet → Shop · Proposed changes" : "Sheet → Shop · Saved changes"}/>
      <Group sw={sw} columns={outgoing} title={sw
        ? dryRun ? "Data ya bidhaa ambayo duka litabadilisha kwenye Google Sheets" : "Data ya bidhaa iliyoandikwa kwenye Google Sheets"
        : dryRun ? "Product data the shop would change in the Sheet" : "Product data written to the Sheet"}/>
      <Group sw={sw} columns={reports} title={sw
        ? "Safu wima za taarifa tu · Duka halipokei mabadiliko kutoka hapa"
        : "Report columns · Information only, never read back"}/>
    </div>
  );
}
