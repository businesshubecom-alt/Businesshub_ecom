import { describe, expect, it } from "vitest";
import { salePrice } from "@/lib/format";

describe("salePrice", () => {
  it("applies the discount percentage to the price", () => {
    expect(salePrice(100000, 25)).toBe(75000);
  });
  it("charges the full price when there is no discount", () => {
    expect(salePrice(49900, 0)).toBe(49900);
  });
  it("rounds to the nearest paisa", () => {
    expect(salePrice(9999, 33)).toBe(6699);
  });
});
