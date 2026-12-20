"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Collapse } from "../motion/Collapse";
import { Appear } from "../motion/Appear";
import { useAdminToast } from "../motion/Toast";
import { useRouter } from "next/navigation";
import { Button, Card, Field, inputClass } from "../ui";
import { AdminNotice } from "../AdminState";
import { saveStaffNoteAction } from "@/lib/admin/staff-note-actions";
import { whenExactly } from "@/lib/admin/format";
import { STAFF_NOTE_LIMIT } from "@/lib/admin/staff-note";

export function StaffNoteEditor({ orderId, note, updatedAt }: { orderId: string; note?: string; updatedAt?: string }) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const editor = useRef<HTMLTextAreaElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const returnFocus = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note ?? "");
  const [previous, setPrevious] = useState<string | null>(updatedAt ?? null);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);
  useEffect(() => {
    if (editing) editor.current?.focus();
    else if (returnFocus.current) { summary.current?.querySelector("button")?.focus({ preventScroll: true }); returnFocus.current = false; }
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
        toast({ message: result.message }); setMessage(result.message); setEditing(false); router.refresh();
      } catch {
        setProblem("The save could not be confirmed. Your text is still here. Reload the order before retrying.");
      } finally { inFlight.current = false; }
    });
  }
  return <Card>
    <div className="admin-card-heading"><h2>Staff note</h2></div>
    <div className="order-note p-4">
      <Appear show={!!problem} className="mb-3"><AdminNotice>{problem}</AdminNotice></Appear>
      <Collapse open={editing}><form onSubmit={event => { event.preventDefault(); save(); }}>
        <Field label="Staff note" hint={`${draft.length}/${STAFF_NOTE_LIMIT} characters.`}>
          <textarea className={inputClass} rows={5} maxLength={STAFF_NOTE_LIMIT}
            value={draft} onChange={event => setDraft(event.target.value)} disabled={pending} ref={editor} />
        </Field>
        <div className="mt-3 flex gap-3">
          <Button type="submit" state={pending ? "busy" : problem ? "failed" : "idle"}>Save note</Button>
          <Button type="button" variant="secondary" disabled={pending} onClick={() => { setEditing(false); setProblem(""); }}>Cancel</Button>
        </div>
      </form></Collapse>
      <Collapse open={!editing}><div ref={summary} className="space-y-3">
        <p className="whitespace-pre-wrap break-words">{note || "No staff note yet."}</p>
        {updatedAt && <p className="text-sm text-slate-500">Last edited {whenExactly(updatedAt)}</p>}
        <Button type="button" variant="secondary" state={message ? "done" : "idle"} onClick={edit}>{note ? "Edit note" : "Add note"}</Button>
      </div></Collapse>
    </div>
  </Card>;
}
