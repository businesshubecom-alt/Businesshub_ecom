import { describe, expect, it } from "vitest";
import { inr, salePrice } from "@/utils/format";

describe("format utilities", () => {
  it("applies discount percentage and rounds to nearest paisa", () => {
    expect(salePrice(100000, 25)).toBe(75000);
    expect(salePrice(49900, 0)).toBe(49900);
    expect(salePrice(9999, 33)).toBe(6699);
  });

  it("formats INR currency cleanly", () => {
    expect(inr(149900)).toContain("1,499");
  });
});
