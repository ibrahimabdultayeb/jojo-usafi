import { describe, expect, it } from "vitest";
import { matches, options, paginate, parseList, updateList } from "./model";

const facets = [
  { key: "brand", label: "Brand", options: options(["A,B", "C"]) },
  { key: "filter", label: "Status", options: options(["low", "hidden"]) },
  { key: "stage", label: "Stage", options: options(["new","awaiting_confirmation","cancelled","delivery_failed"]) },
];
const parse = (query: string) => parseList(new URLSearchParams(query), facets, options(["name","sku"]));

describe("admin list URLs", () => {
  it("combines groups, keeps literal commas, ignores duplicates and unavailable options", () => {
    const state = parse("brand=A%2CB&brand=C&brand=C&filter=low&filter=missing-cost&q=EP01-A02&sort=sku&page=2");
    expect(state.selected).toEqual({brand:["A,B","C"],filter:["low"],stage:[]});
    expect(matches(state,"ep01-a02",{brand:"C",filter:["hidden","low"]})).toBe(true);
    expect(matches(state,"ep01-a02",{brand:"other",filter:"low"})).toBe(false);
    expect(matches(state,"EP01-A01",{brand:"C",filter:"low"})).toBe(false);
    expect(state.sort).toBe("sku");
    expect(state.page).toBe(2);
  });
  it("reads legacy pipeline links and validates sort and pagination", () => {
    expect(parse("stage=new,awaiting_confirmation").selected.stage).toEqual(["awaiting_confirmation","new"]);
    expect(parse("stage=exceptions").selected.stage).toEqual(["cancelled","delivery_failed"]);
    expect(parse("sort=unknown&page=-3")).toMatchObject({sort:"name",page:1});
    expect(paginate(Array.from({length:27},(_,i)=>i),99)).toMatchObject({page:2,rows:[25,26]});
  });
  it("resets paging on a change without losing language or other facets", () => {
    const params = new URLSearchParams("lang=sw&page=3&filter=hidden&q=test");
    expect(updateList(params,{q:"",brand:["A,B","C"]}).toString()).toBe("lang=sw&filter=hidden&brand=A%2CB&brand=C");
  });
});
