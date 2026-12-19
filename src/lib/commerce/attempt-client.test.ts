import { describe, expect, it, vi } from "vitest";
import { ATTEMPT_STORAGE_KEY, readIntent, loadAttempt, saveAttempt, probeStorage, prepareAttempt, attemptFormData, clearAttempt, attemptOutcome, normalizeOutcome, dispatchAttempt, type CheckoutIntent } from "./attempt-client";
import { emptyCheckoutState, type CheckoutErrorCode, type CheckoutState } from "./state";

const key = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const intent: CheckoutIntent = {
  cart:[{sku:"TEST-A",quantity:2}],fullName:"Test Customer",phone:"0712345678",email:"test@example.com",
  zoneSlug:"test-zone",address:"Test address",landmark:"Test landmark",instructions:"Test instructions",
  note:"Test note",paymentPreference:"digital_on_delivery",locale:"sw",
};
function memory() {
  const entries = new Map<string,string>();
  return {getItem:(key:string)=>entries.get(key)??null,setItem:(key:string,value:string)=>{entries.set(key,value);},removeItem:(key:string)=>{entries.delete(key);}};
}
const response = (code:CheckoutErrorCode): CheckoutState => ({...emptyCheckoutState,code,error:code,attemptKey:key});
const success: CheckoutState = {...emptyCheckoutState,attemptKey:key,replayed:true,placed:{
  orderId:other,orderNumber:"TEST-001",totalTzs:1200,subtotalTzs:1000,deliveryFeeTzs:200,zoneName:"Original zone",
  address:"Original address",paymentPreference:"digital_on_delivery",
  items:[{sku:"TEST-A",name:"Original name",packSize:"1L",quantity:2,lineTotal:1000}],
}};

describe("checkout attempt persistence and request identity",()=>{
  it("mints only once, persists before dispatch, and round-trips every field without prices",()=>{
    const storage=memory(), mint=vi.fn(()=>key);
    const first=prepareAttempt(storage,intent,mint);
    expect(loadAttempt(storage)).toEqual(first);
    const data=attemptFormData(first);
    expect(data.get("attemptKey")).toBe(key);
    expect(readIntent(data)).toEqual(intent);
    expect([...data.keys()]).not.toContain("fingerprint");
    expect([...data.keys()]).not.toContain("total");
    expect(prepareAttempt(storage,{...intent,address:"Changed"},mint)).toEqual(first);
    expect(mint).toHaveBeenCalledTimes(1);
  });
  it("survives a refresh and ignores a changed cart, details, payment and locale",()=>{
    const storage=memory();
    prepareAttempt(storage,intent,()=>key);
    const mint=vi.fn(()=>other);
    const retry=prepareAttempt(storage,{...intent,cart:[],fullName:"Other",locale:"en",paymentPreference:"cash_on_delivery"},mint,"recover");
    expect(retry.key).toBe(key);
    expect(retry.intent).toEqual(intent);
    expect(mint).not.toHaveBeenCalled();
  });
  it("does not alias a later draft mutation into the saved snapshot",()=>{
    const storage=memory(), draft=structuredClone(intent);
    prepareAttempt(storage,draft,()=>key);
    draft.cart[0].quantity=99;
    expect(loadAttempt(storage)?.intent.cart[0].quantity).toBe(2);
  });
  it.each(["VALIDATION_ERROR","CHECKOUT_REJECTED"] as const)("allows correction after %s with same key and original locale",code=>{
    const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
    saveAttempt(storage,attemptOutcome(first,response(code)));
    const retry=prepareAttempt(storage,{...intent,address:"Corrected",locale:"en"},()=>{throw Error("must not mint");});
    expect(retry.key).toBe(key);
    expect(retry.intent.address).toBe("Corrected");
    expect(retry.intent.locale).toBe("sw");
    expect(retry.original).toEqual(intent);
    expect(retry.status).toBe("unresolved");
  });
  it("conflict rejects automatic draft retry, and recovers the original snapshot",()=>{
    const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
    saveAttempt(storage,attemptOutcome(first,response("VALIDATION_ERROR")));
    const changed=prepareAttempt(storage,{...intent,address:"Changed"},()=>other);
    saveAttempt(storage,attemptOutcome(changed,response("ATTEMPT_CONFLICT")));
    expect(()=>prepareAttempt(storage,intent,()=>other)).toThrow("explicit choice");
    const recovered=prepareAttempt(storage,intent,()=>other,"recover");
    expect(recovered.key).toBe(key);
    expect(recovered.intent).toEqual(intent);
  });
  it("uncertain correction retries the submitted correction, not a rejected earlier draft",()=>{
    const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
    saveAttempt(storage,attemptOutcome(first,response("CHECKOUT_REJECTED")));
    const changed=prepareAttempt(storage,{...intent,address:"Corrected"},()=>other);
    saveAttempt(storage,attemptOutcome(changed,response("CHECKOUT_UNCERTAIN")));
    expect(prepareAttempt(storage,intent,()=>other,"recover").intent.address).toBe("Corrected");
  });
  it.each(["ATTEMPT_KEY_INVALID","CHECKOUT_UNCERTAIN"] as const)("preserves stored identity after %s",code=>{
    const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
    saveAttempt(storage,attemptOutcome(first,{...response(code),attemptKey:null}));
    expect(prepareAttempt(storage,intent,()=>other,"recover").key).toBe(key);
  });
  it("only explicit clearing permits a new key; clearing a different key preserves it",()=>{
    const storage=memory();prepareAttempt(storage,intent,()=>key);
    clearAttempt(storage,other);expect(loadAttempt(storage)?.key).toBe(key);
    clearAttempt(storage,key);expect(loadAttempt(storage)).toBeNull();
    expect(prepareAttempt(storage,intent,()=>other).key).toBe(other);
  });
  it.each(["{","null",'{"version":2}',JSON.stringify({version:1,key:"invalid"})])("blocks corrupt records without erasing them: %s",raw=>{
    const storage=memory();storage.setItem(ATTEMPT_STORAGE_KEY,raw);
    expect(()=>prepareAttempt(storage,intent,()=>other)).toThrow();
    expect(storage.getItem(ATTEMPT_STORAGE_KEY)).toBe(raw);
  });
  it("blocks quota errors and silently dropped writes",()=>{
    const storage=memory();
    expect(()=>prepareAttempt({...storage,setItem:()=>{throw Error("quota");}},intent,()=>key)).toThrow("quota");
    expect(()=>prepareAttempt({...storage,setItem:()=>{}},intent,()=>key)).toThrow("persisted");
    expect(()=>probeStorage({...storage,setItem:()=>{}})).toThrow();
  });
  it("probe leaves a saved attempt untouched",()=>{
    const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
    probeStorage(storage);expect(loadAttempt(storage)).toEqual(first);
  });
});
describe("outcomes and transport",()=>{
  it("returns the original confirmation on replay",async()=>{
    const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
    const dispatch=vi.fn(async()=>success);
    expect(await dispatchAttempt(dispatch,first)).toEqual(success);
    expect(loadAttempt(storage)).toEqual(first); // UI clears only after rendering.
  });
  it("treats rejection as uncertain without changing saved identity",async()=>{
    const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
    const result=await dispatchAttempt(async()=>{throw Error("network");},first);
    expect(result.code).toBe("CHECKOUT_UNCERTAIN");
    expect(loadAttempt(storage)).toEqual(first);
  });
  it("times out safely and ignores a late response",async()=>{
    vi.useFakeTimers();
    try {
      const storage=memory(), first=prepareAttempt(storage,intent,()=>key);
      let finish!:(value:CheckoutState)=>void;
      const promise=dispatchAttempt(()=>new Promise(resolve=>{finish=resolve;}),first,100);
      await vi.advanceTimersByTimeAsync(100);
      expect((await promise).code).toBe("CHECKOUT_UNCERTAIN");
      finish(success);await Promise.resolve();
      expect(loadAttempt(storage)).toEqual(first);
    } finally {vi.useRealTimers();}
  });
  it.each([null,{}, {...emptyCheckoutState}, {...success,attemptKey:other}, {...success,placed:{orderNumber:"bad"}}])("treats malformed/mismatched response as uncertain",value=>{
    const first=prepareAttempt(memory(),intent,()=>key);
    expect(normalizeOutcome(value as CheckoutState,first).code).toBe("CHECKOUT_UNCERTAIN");
  });
  it.each(["VALIDATION_ERROR","CHECKOUT_REJECTED","ATTEMPT_CONFLICT","ATTEMPT_KEY_INVALID","CHECKOUT_UNCERTAIN"] as const)("accepts stable response code %s",code=>{
    const first=prepareAttempt(memory(),intent,()=>key);
    expect(normalizeOutcome(response(code),first).code).toBe(code);
  });
});

it("never mints an identity for recovery without a saved record",()=>{
  const mint=vi.fn(()=>key);
  expect(()=>prepareAttempt(memory(),intent,mint,"recover")).toThrow("No saved attempt");
  expect(mint).not.toHaveBeenCalled();
});
it("preserves an unresolved attempt when read access throws",()=>{
  const storage=memory();prepareAttempt(storage,intent,()=>key);
  expect(()=>prepareAttempt({...storage,getItem:()=>{throw Error("denied");}},intent,()=>other)).toThrow("denied");
  expect(loadAttempt(storage)?.key).toBe(key);
});
it("does not store prices or an injected fingerprint in an intent",()=>{
  const storage=memory();
  const data=attemptFormData(prepareAttempt(storage,intent,()=>key));
  data.set("fingerprint","injected");data.set("totalTzs","5");
  expect(readIntent(data)).toEqual(intent);
});

import { checkoutAttemptFeedback } from "./attempt-presentation";
import { getDictionary } from "@/lib/i18n";

describe("UI-15 truthful checkout feedback", () => {
  for (const locale of ["en", "sw"] as const) {
    const copy = getDictionary(locale).checkout;
    for (const code of ["CHECKOUT_UNCERTAIN", "ATTEMPT_KEY_INVALID", "ATTEMPT_CONFLICT", "VALIDATION_ERROR", "CHECKOUT_REJECTED"] as const) {
      it(locale + " heading and role for " + code, () => {
        const result = checkoutAttemptFeedback(code, copy);
        const uncertain = !["VALIDATION_ERROR", "CHECKOUT_REJECTED"].includes(code);
        expect(result.title).toBe(uncertain
          ? locale === "en" ? "Your order needs checking" : "Agizo lako linahitaji kukaguliwa"
          : copy.basketProblem);
        expect(result.role).toBe(uncertain ? "status" : "alert");
        if (uncertain) expect(result.title).not.toBe(copy.basketProblem);
      });
    }
  }
});

it("UI-15 saved-attempt recovery does not assert an order exists", () => {
  expect(getDictionary("en").checkout.attempt.recoveryBody).toBe("Your earlier order may still be waiting for confirmation. Check it using the details you submitted, even if your cart or delivery options have changed.");
  expect(getDictionary("sw").checkout.attempt.recoveryBody).toBe("Agizo lako la awali huenda bado linasubiri uthibitisho. Likague kwa kutumia taarifa ulizotuma, hata kama kikapu chako au machaguo ya usafirishaji yamebadilika.");
});
it("UI-15 English copy consistently uses cart", () => {
  const strings = (value: unknown): string[] => typeof value === "string" ? [value] :
    value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
  expect(strings(getDictionary("en")).filter(value => /\bbasket\b/i.test(value))).toEqual([]);
});
