"use client";

import { useEffect, useId, useRef, useState } from "react";
import { feedbackCopy } from "../../motion/feedback";
import { useAdminToast } from "../../motion/Toast";
import { FuseButton } from "../FuseButton";
import { HoldButton } from "../HoldButton";
import "./feedback-showcase.css";

// Sample copy for the isolated kit only. The controls receive localized props.
const examples = {
  en: {
    title: "Feedback and Confirmation", intro: "Try the controls here without changing any records.",
    hold: "Hold To Confirm", hint: "Hold To Discard", failOnce: "Hold To Test Failure",
    instruction: "Hold the button, Space or Enter for 1.2 seconds. Release early to cancel.",
    confirmed: "Confirmed", failed: "Failed · Hold To Retry", disabled: "Unavailable", reset: "Reset",
    fuse: "Timed Undo", remove: "Remove Photo", expired: "Photo Removed", undone: "Photo Restored",
    timeLeft: (n: number) => n === 1 ? "1 second left" : n + " seconds left",
    pause: "Hover or focus to pause. Press Escape on Undo to restore the photo.",
    notices: "Notifications", success: "Success", error: "Error", info: "Info", stack: "Show All",
    swipe: "Swipe down or sideways to dismiss. Errors stay until you act.",
    problem: "Couldn’t Save Changes", removed: "Photo Removed",
  },
  sw: {
    title: "Maoni na Uthibitisho", intro: "Jaribu vitufe hivi bila kubadilisha taarifa zozote.",
    hold: "Shikilia Ili Kuthibitisha", hint: "Shikilia Ili Kufuta", failOnce: "Shikilia Kujaribu Hitilafu",
    instruction: "Shikilia kitufe, Space au Enter kwa sekunde 1.2. Achia mapema ili kughairi.",
    confirmed: "Imethibitishwa", failed: "Hitilafu · Shikilia Kujaribu Tena", disabled: "Haipatikani", reset: "Anza Upya",
    fuse: "Muda wa Kutendua", remove: "Ondoa Picha", expired: "Picha Imeondolewa", undone: "Picha Imerejeshwa",
    timeLeft: (n: number) => "Zimebaki sekunde " + n,
    pause: "Weka kishale au lenga kitufe ili kusitisha muda. Bonyeza Escape kwenye Tendua ili kurejesha picha.",
    notices: "Arifa", success: "Mafanikio", error: "Hitilafu", info: "Taarifa", stack: "Onyesha Zote",
    swipe: "Telezesha chini au pembeni ili kufunga. Arifa za hitilafu hubaki hadi uchukue hatua.",
    problem: "Imeshindikana Kuhifadhi Mabadiliko", removed: "Picha Imeondolewa",
  },
};

function HoldExample({ copy, failOnce = false }: { copy: typeof examples.en; failOnce?: boolean }) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fail = useRef(failOnce);
  useEffect(() => () => clearTimeout(timer.current), []);
  return <HoldButton hint={failOnce ? copy.failOnce : copy.hint} instruction={copy.instruction}
    confirmed={copy.confirmed} failed={copy.failed}
    onConfirm={() => new Promise<void>((resolve, reject) => {
      // Keep simulated work visible long enough to inspect the pending indicator.
      timer.current = setTimeout(() => {
        if (fail.current) {
          fail.current = false;
          reject(new Error("Simulated failure"));
        } else resolve();
      }, 1100);
    })}/>;
}

/** Render inside the admin shell to use its existing locale and toast stack. */
export function FeedbackShowcase() {
  const { toast, copy } = useAdminToast();
  const t = copy === feedbackCopy.sw ? examples.sw : examples.en;
  const heading = useId();
  const [attempt, setAttempt] = useState(0);
  const [removed, setRemoved] = useState(false);
  const [settled, setSettled] = useState(false);
  const saved = () => toast({ message: copy.saved });
  const problem = () => toast({ message: t.problem, tone: "error", retry: saved });
  const info = () => toast({ message: t.removed, tone: "info",
    action: { label: copy.undo, onClick: () => toast({ message: t.undone }) } });

  return <section className="admin-feedback-demo" aria-labelledby={heading}>
    <header>
      <h2 id={heading}>{t.title}</h2>
      <p>{t.intro}</p>
    </header>
    <div>
      <h3>{t.hold}</h3>
      <p>{t.instruction}</p>
      <div className="admin-feedback-examples">
        <HoldExample key={attempt} copy={t}/>
        <HoldExample key={"failure-" + attempt} copy={t} failOnce/>
        <HoldButton hint={t.disabled} instruction={t.instruction} confirmed={t.confirmed}
          failed={t.failed} disabled onConfirm={() => {}}/>
        <button type="button" className="admin-demo-trigger" onClick={() => setAttempt(n => n + 1)}>{t.reset}</button>
      </div>
    </div>
    <div>
      <h3>{t.fuse}</h3>
      <p>{t.pause}</p>
      <div className="admin-feedback-examples">
        {!removed || settled ? <button type="button" className="admin-demo-trigger"
          onClick={() => { setRemoved(!removed); setSettled(false); }}>{removed ? t.reset : t.remove}</button> : null}
        {removed && <FuseButton label={copy.undo} timeLeft={t.timeLeft} expired={t.expired} undone={t.undone}
          onExpire={() => setSettled(true)} onUndo={() => setSettled(true)}/>}
      </div>
    </div>
    <div>
      <h3>{t.notices}</h3>
      <p>{t.swipe}</p>
      <div className="admin-feedback-examples">
        <button type="button" className="admin-demo-trigger" onClick={saved}>{t.success}</button>
        <button type="button" className="admin-demo-trigger" onClick={problem}>{t.error}</button>
        <button type="button" className="admin-demo-trigger" onClick={info}>{t.info}</button>
        <button type="button" className="admin-demo-trigger" onClick={() => { saved(); info(); problem(); }}>{t.stack}</button>
      </div>
    </div>
  </section>;
}
