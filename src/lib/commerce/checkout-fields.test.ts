import { describe, expect, it } from "vitest";
import { contactFields, deliveryFields, validateFields } from "./checkout-fields";

const valid = {
  fullName: "Local QA", phone: "+255 (0)712 884 210", email: "",
  zoneSlug: "local", address: "Test road", instructions: "",
};

describe("checkout field errors", () => {
  it("validates all contact fields before asking for delivery details", () => {
    expect(validateFields({ ...valid, fullName: " A ", phone: "12345", email: "invalid", address: "" }, contactFields))
      .toEqual({ fullName: "fullName", phone: "phone", email: "email" });
    expect(validateFields(valid)).toEqual({});
  });
  it.each([["", "phoneRequired"], ["0812 abc", "phoneDigits"], ["0812884210", "phone"]])(
    "identifies the phone error for %s", (phone, reason) => {
      expect(validateFields({ ...valid, phone })).toEqual({ phone: reason });
    },
  );
  it("checks trimmed delivery fields without requiring optional notes", () => {
    expect(validateFields({ ...valid, zoneSlug: "", address: "  abc ", phone: "" }, deliveryFields))
      .toEqual({ zoneSlug: "zoneSlug", address: "address" });
  });
});
