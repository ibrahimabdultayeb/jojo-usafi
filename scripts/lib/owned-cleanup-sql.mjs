const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const columns = { products: "sku", customers: "notes", orders: "customer_note", delivery_zones: "notes" };

/**
 * Compile confirmed creation receipts only. No phone, broad prefix, snapshot,
 * trigger disabling, or implicit child deletion. The row lock prevents a new FK
 * reference racing the dependency check. Any extant dependency fails closed.
 * Ledger/child fixtures must be removed by separately reviewed exact-ID adapters.
 */
export function renderOwnedCleanup(run, receipts) {
  if (!uuid.test(run?.runId ?? "") || run.marker !== "QA-RUN:" + run.runId ||
      run.sku !== "ZZ" + run.runId.replaceAll("-", "").toUpperCase() + "-P1") {
    throw new Error("BLOCKED: cleanup.run");
  }
  if (!Array.isArray(receipts) || !receipts.length) throw new Error("BLOCKED: cleanup.empty-journal");
  const seen = new Set();
  const rows = receipts.map(row => {
    const marker = row.table === "products" ? run.sku : run.marker;
    if (!Object.hasOwn(columns, row.table) || columns[row.table] !== row.column ||
        !uuid.test(row.id ?? "") || row.marker !== marker || seen.has(row.table + row.id)) {
      throw new Error("BLOCKED: cleanup.receipt");
    }
    seen.add(row.table + row.id);
    return { table: row.table, id: row.id, column: row.column, marker };
  }).reverse();
  // All input fields are constrained above; quote JSON defensively as well.
  const json = JSON.stringify(rows).replaceAll("'", "''");
  return `begin;
do $qa_cleanup$
declare
  owned jsonb;
  target_table regclass;
  owned_id uuid;
  marker_column text;
  marker_value text;
  matched integer;
  dependency record;
  referenced boolean;
begin
  for owned in select value from jsonb_array_elements('${json}'::jsonb)
  loop
    target_table := ('public.' || (owned->>'table'))::regclass;
    owned_id := (owned->>'id')::uuid;
    marker_column := owned->>'column';
    marker_value := owned->>'marker';

    execute format('select 1 from %s where id = $1 and %I = $2 for update', target_table, marker_column)
      into matched using owned_id, marker_value;
    if matched is distinct from 1 then
      raise exception 'BLOCKED: cleanup ownership missing or changed';
    end if;

    for dependency in
      select c.conrelid::regclass as child_table, c.conkey, c.confkey,
             a.attname as child_column, parent.attname as parent_column
        from pg_constraint c
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
        join pg_attribute parent on parent.attrelid = c.confrelid and parent.attnum = c.confkey[1]
       where c.contype = 'f' and c.confrelid = target_table
    loop
      if cardinality(dependency.conkey) <> 1 or cardinality(dependency.confkey) <> 1
         or dependency.parent_column <> 'id' then
        raise exception 'BLOCKED: unsupported cleanup dependency';
      end if;
      execute format('select exists(select 1 from %s where %I = $1)',
                     dependency.child_table, dependency.child_column)
        into referenced using owned_id;
      if referenced then
        raise exception 'BLOCKED: cleanup dependency remains; no cascade permitted';
      end if;
    end loop;

    execute format('delete from %s where id = $1 and %I = $2', target_table, marker_column)
      using owned_id, marker_value;
    get diagnostics matched = row_count;
    if matched <> 1 then raise exception 'BLOCKED: cleanup count'; end if;
  end loop;
end
$qa_cleanup$;
commit;
`;
}
