"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, inputClass } from "../ui";
import { AdminNotice } from "../AdminState";
import { saveStaffNoteAction } from "@/lib/admin/staff-note-actions";
import { whenExactly } from "@/lib/admin/format";
import { STAFF_NOTE_LIMIT } from "@/lib/admin/staff-note";

export function StaffNoteEditor({ orderId, note, updatedAt }: { orderId: string; note?: string; updatedAt?: string }) {
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note ?? "");
  const [previous, setPrevious] = useState<string | null>(updatedAt ?? null);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);
  useEffect(() => {
    if (!editing && returnFocus.current) { heading.current?.focus(); returnFocus.current = false; }
  }, [editing]);
  function edit() {
    returnFocus.current = true;
    setDraft(note ?? ""); setPrevious(updatedAt ?? null);
    setProblem(""); setMessage(""); setEditing(true);
  }
  function save() {
    if (inFlight.current) return;
    inFlight.current = true;
    setProblem(""); setMessage("");
    startTransition(async () => {
      try {
        const result = await saveStaffNoteAction(orderId, draft, previous);
        if (!result.ok) { setProblem(result.message); return; }
        setMessage(result.message); setEditing(false); router.refresh();
      } catch {
        setProblem("The save could not be confirmed. Your text is still here. Reload the order before retrying.");
      } finally { inFlight.current = false; }
    });
  }
  return <Card>
    <div className="admin-card-heading"><h2 ref={heading} tabIndex={-1}>Staff note</h2></div>
    <div className="space-y-3 p-4">
      {problem && <AdminNotice>{problem}</AdminNotice>}
      {message && <p role="status">{message}</p>}
      {editing ? <form onSubmit={event => { event.preventDefault(); save(); }}>
        <Field label="Staff note" hint={`${draft.length}/${STAFF_NOTE_LIMIT} characters.`}>
          <textarea className={inputClass} rows={5} maxLength={STAFF_NOTE_LIMIT}
            value={draft} onChange={event => setDraft(event.target.value)} disabled={pending} autoFocus />
        </Field>
        <div className="mt-3 flex gap-3">
          <Button type="submit" disabled={pending} busy={pending}>Save note</Button>
          <Button type="button" variant="secondary" disabled={pending} onClick={() => { setEditing(false); setProblem(""); }}>Cancel</Button>
        </div>
      </form> : <>
        <p className="whitespace-pre-wrap break-words">{note || "No staff note yet."}</p>
        {updatedAt && <p className="text-sm text-slate-500">Last edited {whenExactly(updatedAt)}</p>}
        <Button type="button" variant="secondary" onClick={edit}>{note ? "Edit note" : "Add note"}</Button>
      </>}
    </div>
  </Card>;
}
