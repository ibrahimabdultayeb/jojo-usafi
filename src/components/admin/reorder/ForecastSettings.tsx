"use client";

import { useState } from "react";
import { saveForecast } from "@/app/(admin)/admin/more/analytics/reorder/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";
import type { Forecast } from "@/lib/admin/stock-forecast";
import { fill } from "@/lib/i18n";
import { useAdminCopy } from "../AdminLocale";
import { Sheet } from "../ui";
import { AdminIcon } from "../kit/AdminIcon";
import styles from "./reorder.module.css";

function Editor({ supplier, lead, cover, onSaved }: {
  onSaved: () => void;
  supplier?: { id: string; name: string }; lead: number | null; cover?: number;
}) {
  const t = useAdminCopy().adminReorder;
  const [days, setDays] = useState(String(lead ?? ""));
  const [target, setTarget] = useState(String(cover ?? ""));
  const [status, setStatus] = useState<{ error: boolean | string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const saved = await saveForecast(supplier
        ? { supplier: supplier.id, lead: days === "" ? null : Number(days) }
        : { lead: Number(days), cover: Number(target) });
      setStatus(saved);
      if (!saved.error) onSaved();
    } catch {
      setStatus({ error: true });
    } finally {
      setBusy(false);
    }
  }

  return <form action={submit} className={styles.form} onChange={() => setStatus(null)}>
    <label>{supplier?.name ?? t.defaultLead}
      <input type="number" name="lead" inputMode="numeric" min={0} max={32767} required={!supplier}
        readOnly={busy} value={days} onChange={e => setDays(e.target.value)}/>
    </label>
    {!supplier && <label>{t.cover}
      <input type="number" name="cover" inputMode="numeric" min={1} max={32767} required
        readOnly={busy} value={target} onChange={e => setTarget(e.target.value)}/>
    </label>}
    <SubmitButton className="admin-link-button">{t.save}</SubmitButton>
    {status && <span role={status.error ? "alert" : "status"} data-error={!!status.error}>
      <AdminIcon name={status.error ? "error" : "check"} size={16}/>
      {typeof status.error === "string" ? status.error : status.error ? t.failed : t.saved}
    </span>}
  </form>;
}

export function ForecastSettings({ data, onSaved }: { data: Forecast; onSaved: () => void }) {
  const copy = useAdminCopy();
  const t = copy.adminReorder;
  const [editing, setEditing] = useState(false);
  return <section className={styles.settings}>
    <div className={styles.summary}>
      <span><AdminIcon name="outForDelivery"/>{fill(data.defaultLead === 1 ? t.oneLead : t.summary, { lead: data.defaultLead })}</span>
      <span><AdminIcon name="inventory"/>{fill(data.cover === 1 ? t.oneCover : t.target, { cover: data.cover })}</span>
      {data.suppliers && <button type="button" aria-haspopup="dialog" aria-expanded={editing} className="admin-link-button admin-link-secondary"
        onClick={() => setEditing(true)}>
        <AdminIcon name="edit" size={16}/>{t.edit}
      </button>}
    </div>
    {data.suppliers && <Sheet open={editing} onClose={() => setEditing(false)} title={copy.admin.more.items.reorder.label}>
      <div className={styles.edit}>
        <Editor onSaved={onSaved} lead={data.defaultLead} cover={data.cover}/>
        {!!data.suppliers.length && <>
          <h2>{t.supplier}</h2><p>{t.inherit}</p>
          {data.suppliers.map(s => <Editor onSaved={onSaved} key={s.id} supplier={s} lead={s.lead}/>)}
        </>}
      </div>
    </Sheet>}
  </section>;
}
