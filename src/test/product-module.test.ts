import { describe, expect, it } from "vitest";
import { validateCategoryAttributes } from "@/lib/category-helpers";
import {
  calculateProductPricing,
  generateProductSlug,
  generateSkuCandidate,
} from "@/lib/product-pricing";
import { sanitizeRichHtml, stripHtmlToText } from "@/lib/sanitize-html";
import { fullProductSchema } from "@/validations/schemas";

describe("Add Product module utilities", () => {
  it("calculates tax-inclusive GST without double-taxing", () => {
    const calc = calculateProductPricing({
      mrpPaise: 150000,
      sellingPricePaise: 118000,
      gstPercent: 18,
      taxMode: "inclusive",
      commissionPercent: 10,
      tcsPercent: 1,
      tdsPercent: 0.1,
    });

    expect(calc.finalPricePaise).toBe(118000);
    expect(calc.taxableValuePaise).toBe(100000);
    expect(calc.gstAmountPaise).toBe(18000);
    expect(calc.discountPaise).toBe(32000);
    expect(calc.commissionAmountPaise).toBe(11800);
    expect(calc.tcsAmountPaise).toBe(1000);
    expect(calc.tdsAmountPaise).toBe(100);
    expect(calc.vendorSettlementPaise).toBe(105100);
  });

  it("calculates tax-exclusive GST and adds tax to final price", () => {
    const calc = calculateProductPricing({
      mrpPaise: 120000,
      sellingPricePaise: 100000,
      gstPercent: 18,
      taxMode: "exclusive",
      commissionPercent: 10,
      tcsPercent: 1,
      tdsPercent: 0,
    });

    expect(calc.taxableValuePaise).toBe(100000);
    expect(calc.gstAmountPaise).toBe(18000);
    expect(calc.finalPricePaise).toBe(118000);
    expect(calc.vendorSettlementPaise).toBe(89000);
  });

  it("generates SEO slugs and formatted unique-style SKUs", () => {
    expect(generateProductSlug("Sony WH-1000XM5 Wireless Headphones!")).toBe(
      "sony-wh-1000xm5-wireless-headphones",
    );
    const sku = generateSkuCandidate("Cotton Shirt", "fashion");
    expect(sku).toMatch(/^BH-FAS-COTSHI-\d{4}$/);
  });

  it("sanitizes unsafe HTML tags and extracts clean plain text", () => {
    const dirty =
      '<p>Hello <b>World</b></p><script>alert(1)</script><a href="javascript:evil()">Bad</a><a href="https://bznesshub.com">Good</a>';
    const clean = sanitizeRichHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("<b>World</b>");
    expect(clean).toContain('href="https://bznesshub.com"');
    expect(stripHtmlToText(clean)).toBe("Hello World Bad Good");
  });

  it("validates extended dynamic category attribute types", () => {
    const result = validateCategoryAttributes(
      [
        { name: "size", label: "Size", type: "radio", required: true, options: ["S", "M", "L"] },
        {
          name: "colors",
          label: "Colors",
          type: "multiselect",
          required: true,
          options: ["Red", "Blue", "Black"],
        },
        { name: "expiry", label: "Expiry Date", type: "date", required: true },
        { name: "assembly", label: "Assembly Required", type: "checkbox", required: false },
      ],
      {
        size: "M",
        colors: ["Red", "Black"],
        expiry: "2027-06-30",
        assembly: true,
      },
    );

    expect(result.valid).toBe(true);
    expect(result.normalized.size).toBe("M");
    expect(result.normalized.colors).toEqual(["Red", "Black"]);
    expect(result.normalized.assembly).toBe(true);
  });

  it("rejects products where MRP is lower than Selling Price", () => {
    const parsed = fullProductSchema.safeParse({
      name: "Test Item",
      categoryId: "cat-1",
      brandId: "brand-1",
      mrpRupees: 500,
      sellingPriceRupees: 800,
      quantity: 10,
    });
    expect(parsed.success).toBe(false);
  });
});
