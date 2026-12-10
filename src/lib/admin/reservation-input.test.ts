import { describe, expect, it } from "vitest";
import { parseReservationMinutes } from "./reservation-input";
describe("reservation minutes preserve intent",()=>{
  it.each(["-5","1.5","0","abc","1e3","2147483648"])("rejects %s without silently rewriting it",raw=>expect(parseReservationMinutes(raw)).toEqual({ok:false}));
  it("allows explicitly empty settings and whole minutes",()=>{
    expect(parseReservationMinutes(" ")).toEqual({ok:true,value:null});
    expect(parseReservationMinutes(" 30 ")).toEqual({ok:true,value:30});
  });
});

