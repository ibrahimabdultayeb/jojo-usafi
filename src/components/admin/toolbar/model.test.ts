import { describe, expect, it } from "vitest";
import { deviceSize, showBottomPager, pageLinks, pageRange, matches, options, paginate, parseList, updateList } from "./model";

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

describe("server paging", () => {
  it("validates URL values and lets a link override only this device's default", () => {
    const storage = { getItem: (key: string) => key === "admin.per:orders" ? "50" : "12" };
    expect(deviceSize("orders", storage)).toBe(50);
    expect(deviceSize("reorder", storage)).toBe(25);
    const read = (q: string) => parseList(new URLSearchParams(q), [], options(["sku"]), deviceSize("orders", storage));
    expect(read("per=10&view=board&page=3")).toMatchObject({ per:10, view:"board", page:3 });
    expect(read("per=1e2&view=bad&page=2147483648")).toMatchObject({ per:50, view:"list", page:1 });
    expect(parse("")).toMatchObject({ per:25, view:"list" });
  });
  it("clamps after deletions and resets list and board on query changes", () => {
    expect(pageRange(26, 9, 25)).toEqual({ total:26, page:2, pages:2, from:26, to:26 });
    expect(pageRange(0, 3, 10)).toMatchObject({ page:1, pages:1, from:0, to:0 });
    for (const key of ["sort","q","per","stage"]) {
      const url = updateList(new URLSearchParams("lang=sw&page=4&more.now=2"), { [key]:"10" });
      expect(url.toString()).toBe("lang=sw&" + key + "=10");
    }
  });
  it("uses displayed rows and the viewport, including short final pages", () => {
    expect(showBottomPager(11, false)).toBe(true);
    expect(showBottomPager(10, false)).toBe(false);
    expect(showBottomPager(10, true)).toBe(true);
    expect(showBottomPager(0, true)).toBe(false);
    const last = pageRange(201, 3, 100);
    expect(showBottomPager(last.to - last.from + 1, false)).toBe(false);
    expect(showBottomPager(1, true)).toBe(true);
  });
  it("always includes the current page and endpoints", () => {
    expect(pageLinks(5, 10)).toEqual([1,null,4,5,6,null,10]);
    for (const compact of [false,true]) for (let page = 1; page <= 21; ++page) {
      const links = pageLinks(page, 21, compact);
      expect(links).toHaveLength(compact ? 5 : 7);
      expect(links).toEqual(expect.arrayContaining([1,page,21]));
    }
  });
});
