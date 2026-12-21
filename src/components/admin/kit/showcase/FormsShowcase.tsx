"use client";

import { useState } from "react";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { JellyRadio } from "../JellyRadio";
import { PageHeader } from "../PageHeader";
import { ScrubField } from "../ScrubField";
import { SpringCheck } from "../SpringCheck";
import styles from "./FormsShowcase.module.css";

// Display samples for the private kit only. No writes, routes or business defaults.
const samples = {
  en: {
    kit: "Admin Kit", forms: "Forms", title: "Form Controls",
    description: "Try the controls here. Changes stay in this example.",
    reset: "Reset Examples", errors: "Show Validation", lock: "Disable Controls",
    choices: "Single Choice", method: "Payment Method", cash: "Cash", mobile: "Mobile Money",
    card: "Card", reason: "Reason", unavailable: "Item Unavailable", changed: "Customer Request",
    choose: "Select a reason.", role: "Staff Role", owner: "Owner", manager: "Manager",
    packing: "Packing Checklist", all: "Select All", detail: "Check both steps before packing.",
    count: "Count Items", labels: "Check Labels", closed: "Seal Package",
    quantities: "Quantities", stock: "Stock Count", units: "units", up: "Increase", down: "Decrease",
    help: "Type a count or use the arrows. Hold Shift for steps of ten.",
    bound: "Enter a count from 0 to 100.", batch: "Pack Size", pair: "Choose an even quantity from 2 to 20.",
    minimum: "Minimum", maximum: "Maximum", locked: "Reserved",
  },
  sw: {
    kit: "Vifaa vya Usimamizi", forms: "Fomu", title: "Vidhibiti vya Fomu",
    description: "Jaribu vidhibiti hivi. Mabadiliko yatabaki kwenye mfano huu.",
    reset: "Rejesha Mifano", errors: "Onyesha Hitilafu", lock: "Zima Vidhibiti",
    choices: "Chaguo Moja", method: "Njia ya Malipo", cash: "Taslimu", mobile: "Malipo kwa Simu ya Mkononi",
    card: "Kadi", reason: "Sababu", unavailable: "Bidhaa Haipatikani", changed: "Ombi la Mteja",
    choose: "Chagua sababu.", role: "Wajibu wa Mfanyakazi", owner: "Mmiliki", manager: "Meneja",
    packing: "Orodha ya Ukaguzi", all: "Chagua Zote", detail: "Kagua hatua zote mbili kabla ya kufunga.",
    count: "Hesabu Bidhaa", labels: "Kagua Lebo", closed: "Funga Kifurushi",
    quantities: "Idadi", stock: "Idadi ya Bidhaa", units: "vipande", up: "Ongeza", down: "Punguza",
    help: "Andika idadi au tumia mishale. Shikilia Shift kubadilisha kwa kumi.",
    bound: "Weka idadi kati ya 0 na 100.", batch: "Idadi kwa Kifurushi", pair: "Chagua namba shufwa kati ya 2 na 20.",
    minimum: "Kiwango cha Chini", maximum: "Kiwango cha Juu", locked: "Zilizohifadhiwa",
  },
};

type SampleCopy = typeof samples.en;

export function FormsShowcase({ locale = "en", copy = samples[locale] }: {
  locale?: "en" | "sw";
  copy?: SampleCopy;
} = {}) {
  const [reset, setReset] = useState(0);
  const [locked, setLocked] = useState(false);
  const [errors, setErrors] = useState(true);
  function restore() {
    setLocked(false);
    setErrors(true);
    setReset(n => n + 1);
  }
  return (
    <section className={styles.showcase} lang={locale}>
      <PageHeader headingLevel={2} title={copy.title} description={copy.description}
        breadcrumb={<>{copy.kit}<AdminIcon name="chevronRight" size={16} />{copy.forms}</>}
        actions={<button type="button" className="admin-link-button admin-link-secondary" onClick={restore}>
          <AdminIcon name="reset" />{copy.reset}
        </button>}
        toolbar={<>
          <SpringCheck label={copy.errors} checked={errors} onChange={setErrors} />
          <SpringCheck label={copy.lock} checked={locked} onChange={setLocked} />
        </>}
      />
      <Examples key={reset} copy={copy} disabled={locked} errors={errors} />
    </section>
  );
}

function Examples({ copy: t, disabled, errors }: { copy: SampleCopy; disabled: boolean; errors: boolean }) {
  const [reason, setReason] = useState("");
  const [count, setCount] = useState(true);
  const [labels, setLabels] = useState(false);
  const [stock, setStock] = useState(12);
  const [pack, setPack] = useState(3);
  const [low, setLow] = useState(0);
  const [high, setHigh] = useState(100);
  const buttons = (label: string) => ({
    decreaseLabel: `${t.down} · ${label}`, increaseLabel: `${t.up} · ${label}`,
  });
  return (
    <div className={styles.grid}>
      <section className={styles.panel}>
        <PageHeader headingLevel={2} title={t.choices} />
        <JellyRadio label={t.method} disabled={disabled} defaultValue="cash" items={[
          { value: "cash", label: t.cash }, { value: "mobile", label: t.mobile },
          { value: "card", label: t.card, disabled: true },
        ]} />
        <JellyRadio label={t.reason} required disabled={disabled} items={[
          { value: "unavailable", label: t.unavailable }, { value: "request", label: t.changed },
        ]} value={reason} onChange={setReason} error={errors && !reason ? t.choose : undefined} />
        <JellyRadio label={t.role} disabled defaultValue="manager" items={[
          { value: "owner", label: t.owner }, { value: "manager", label: t.manager },
        ]} />
      </section>

      <section className={styles.panel}>
        <PageHeader headingLevel={2} title={t.packing} />
        <SpringCheck label={t.all} description={t.detail} disabled={disabled}
          checked={count && labels} indeterminate={count !== labels}
          onChange={next => { setCount(next); setLabels(next); }} />
        <div className={styles.steps}>
          <SpringCheck label={t.count} disabled={disabled} checked={count} onChange={setCount} />
          <SpringCheck label={t.labels} disabled={disabled} checked={labels} onChange={setLabels} />
          <SpringCheck label={t.closed} disabled />
        </div>
      </section>

      <section className={`${styles.panel} ${styles.numbers}`}>
        <PageHeader headingLevel={2} title={t.quantities} />
        <ScrubField label={t.stock} value={stock} onChange={setStock} min={0} max={100}
          suffix={t.units} hint={t.help} invalidMessage={t.bound} disabled={disabled} {...buttons(t.stock)} />
        <ScrubField label={t.batch} value={pack} onChange={setPack} min={2} max={20} step={2}
          error={errors && pack % 2 !== 0 ? t.pair : undefined} invalidMessage={t.pair}
          disabled={disabled} {...buttons(t.batch)} />
        <ScrubField label={t.minimum} value={low} onChange={setLow} max={100} disabled={disabled} {...buttons(t.minimum)} />
        <ScrubField label={t.maximum} value={high} onChange={setHigh} max={100} disabled={disabled} {...buttons(t.maximum)} />
        <ScrubField label={t.locked} value={3} onChange={() => {}} suffix={t.units} disabled {...buttons(t.locked)} />
      </section>
    </div>
  );
}
