import { describe, expect, it } from "vitest";
import { projectRefFromUrl, targetAttestation } from "./target-attestation";

const DEV_URL = "https://dyjhacbbedytcstxxjzl.supabase.co";
const ORIGIN = "http://localhost:3003";

describe("projectRefFromUrl", () => {
  it("takes the first label of a public Supabase API hostname", () => {
    expect(projectRefFromUrl(DEV_URL)).toBe("dyjhacbbedytcstxxjzl");
  });

  it("refuses the dashboard address, garbage and nothing", () => {
    expect(projectRefFromUrl("https://supabase.com/dashboard/project/abc")).toBeNull();
    expect(projectRefFromUrl("not a url")).toBeNull();
    expect(projectRefFromUrl(undefined)).toBeNull();
    expect(projectRefFromUrl("")).toBeNull();
  });
});

describe("targetAttestation", () => {
  it("answers only on staging", () => {
    expect(targetAttestation({ APP_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: DEV_URL }, ORIGIN)).toBeNull();
    expect(targetAttestation({ NEXT_PUBLIC_SUPABASE_URL: DEV_URL }, ORIGIN)).toBeNull();
  });

  it("answers nothing without a usable database URL", () => {
    expect(targetAttestation({ APP_ENV: "staging" }, ORIGIN)).toBeNull();
    expect(targetAttestation({ APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_URL: "nope" }, ORIGIN)).toBeNull();
  });

  it("reports the project ref, the request origin and the staging label", () => {
    expect(targetAttestation({ APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_URL: DEV_URL }, ORIGIN)).toEqual({
      projectRef: "dyjhacbbedytcstxxjzl",
      appOrigin: ORIGIN,
      appEnv: "staging",
    });
  });

  it("prefers the canonical site origin when one is configured, ignoring its path", () => {
    const result = targetAttestation(
      { APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_URL: DEV_URL, NEXT_PUBLIC_SITE_URL: "https://shop.example/sw/" },
      ORIGIN,
    );
    expect(result?.appOrigin).toBe("https://shop.example");
  });

  it("falls back to the request origin when the site URL is unparsable", () => {
    const result = targetAttestation(
      { APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_URL: DEV_URL, NEXT_PUBLIC_SITE_URL: "::broken::" },
      ORIGIN,
    );
    expect(result?.appOrigin).toBe(ORIGIN);
  });

  it("never includes anything but the three public fields", () => {
    const result = targetAttestation({ APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_URL: DEV_URL }, ORIGIN);
    expect(Object.keys(result ?? {}).sort()).toEqual(["appEnv", "appOrigin", "projectRef"]);
  });
});
