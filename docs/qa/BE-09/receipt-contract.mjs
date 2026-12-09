// Pure reference adapter for QA review; not registered in any runner.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const validUuid=value=>typeof value==="string" && uuid.test(value);
const columns={products:"sku",customers:"notes",delivery_zones:"notes",orders:"customer_note"};
const fail=()=>{throw new Error("BLOCKED: cleanup.contract");};
export function cleanupRequest(binding,receipts) {
  if (!binding || !validUuid(binding.owner) || !validUuid(binding.runId) ||
      binding.projectRef!=="dyjhacbbedytcstxxjzl" || binding.marker!=="QA-RUN:"+binding.runId ||
      !Array.isArray(receipts) || receipts.length<1 || receipts.length>1000) fail();
  const seen=new Set();
  const normalized=receipts.map(row=>{
    if (!row || !Object.hasOwn(columns,row.table) || row.column!==columns[row.table] ||
        !validUuid(row.id) || row.confirmed!==true) fail();
    const marker=row.table==="products" ? "ZZ"+binding.runId.replaceAll("-","").toUpperCase()+"-P1" : binding.marker;
    const key=row.table+":"+row.id;
    if (seen.has(key) || row.marker!==marker) fail();
    seen.add(key);
    if (row.table==="orders" && !validUuid(row.attemptKey)) fail();
    return {table:row.table,id:row.id,column:row.column,marker,confirmed:true,
      ...(row.table==="orders"?{attemptKey:row.attemptKey}:{})};
  });
  return {owner:binding.owner,projectRef:binding.projectRef,runId:binding.runId,
    marker:binding.marker,receipts:normalized};
}
export function verifyCleanupResult(request,response) {
  const normalized=cleanupRequest(request,request.receipts);
  if (!response || response.projectRef!==normalized.projectRef || response.runId!==normalized.runId ||
      response.count!==normalized.receipts.length || !Array.isArray(response.deleted) ||
      response.deleted.length!==normalized.receipts.length) fail();
  const pending=new Set(normalized.receipts.map(r=>r.table+":"+r.id));
  for(const row of response.deleted) {
    if (!row || typeof row.table!=="string" || !validUuid(row.id) || row.count!==1 || !pending.delete(row.table+":"+row.id)) fail();
  }
  if (pending.size) fail();
  return true;
}
