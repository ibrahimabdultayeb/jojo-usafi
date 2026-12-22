import { describe, expect, it } from "vitest";
import { allowedStep, historyStep, readDraft, type CheckoutDraft } from "./checkout-draft";

const draft: CheckoutDraft = {
  locale: "en",
  details: { fullName: "Local QA", phone: "0712000000", email: "", address: "Test road", instructions: "Gate" },
  zoneSlug: "local", time: "09:30", paymentPreference: "digital_on_delivery", remember: false, errors: {},
};
function read(raw: string) {
  return readDraft({ getItem: () => raw, setItem() {}, removeItem() {} });
}

describe("tab checkout draft", () => {
  it("restores editable fields only, including an unfinished phone", () => {
    const edited = { ...draft, details: { ...draft.details, phone: "07" } };
    expect(read(JSON.stringify({ ...edited, attemptKey: "old", submit: true, cart: [{}] }))).toEqual(edited);
    expect(read("{")).toBeNull();
    expect(read(JSON.stringify({ ...draft, details: null }))).toBeNull();
  });
  it("allows Back and Forward without skipping invalid or server-rejected fields", () => {
    expect(allowedStep(historyStep("#step-3"), draft)).toBe(3);
    expect(allowedStep(historyStep("#step-2"), draft)).toBe(2);
    expect(allowedStep(historyStep(""), draft)).toBe(1);
    expect(allowedStep(3, { ...draft, zoneSlug: "" })).toBe(2);
    expect(allowedStep(3, { ...draft, errors: { phone: "phoneDigits" } })).toBe(1);
    expect(allowedStep(2, { ...draft, details: { ...draft.details, phone: "123" } })).toBe(1);
  });
});
