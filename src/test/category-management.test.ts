import { describe, expect, it } from "vitest";
import {
  buildCategoryList,
  isCategoryEffectivelyActive,
  slugifyCategory,
  validateCategoryAttributes,
} from "@/lib/category-helpers";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { categorySchema } from "@/validations/schemas";

describe("Dynamic category management helpers", () => {
  it("slugifies category names and validates category schema", () => {
    expect(slugifyCategory("Men's Ethnic Wear!")).toBe("men-s-ethnic-wear");
    expect(
      categorySchema.safeParse({
        name: "Electronics",
        slug: "electronics",
        displayOrder: 1,
        isActive: true,
        attributes: [{ name: "warranty_months", label: "Warranty", type: "number", required: true, options: [] }],
      }).success,
    ).toBe(true);
    expect(categorySchema.safeParse({ name: "A", slug: "INVALID SLUG!" }).success).toBe(false);
  });

  it("validates required category-specific attributes (text, number, select, boolean)", () => {
    const schema = [
      { name: "size", label: "Size", type: "select" as const, required: true, options: ["S", "M", "L"] },
      { name: "weight", label: "Weight (g)", type: "number" as const, required: true },
      { name: "washable", label: "Washable", type: "boolean" as const, required: false },
    ];

    expect(validateCategoryAttributes(schema, { size: "M", weight: "250", washable: true })).toEqual({
      valid: true,
      normalized: { size: "M", weight: 250, washable: true },
    });
    expect(validateCategoryAttributes(schema, { size: "XL", weight: 250 }).valid).toBe(false);
    expect(validateCategoryAttributes(schema, { size: "M" }).valid).toBe(false);
  });

  it("builds nested trees, hides descendants of inactive parents, and attaches counts", () => {
    const raw = [
      { id: "c1", name: "Fashion", slug: "fashion", parentCategory: null, isActive: false, displayOrder: 1 },
      { id: "c2", name: "Men", slug: "men", parentCategory: "c1", isActive: true, displayOrder: 1 },
      { id: "c3", name: "Electronics", slug: "electronics", parentCategory: null, isActive: true, displayOrder: 2 },
      { id: "c4", name: "Audio", slug: "audio", parentCategory: "c3", isActive: true, displayOrder: 1 },
    ];
    const byId = new Map(raw.map((r) => [r.id, r]));
    expect(isCategoryEffectivelyActive("c2", byId)).toBe(false);
    expect(isCategoryEffectivelyActive("c4", byId)).toBe(true);

    const activeList = buildCategoryList(raw, {
      includeInactive: false,
      productCountByCatId: new Map([["c3", 5]]),
      productCountBySubId: new Map([["c4", 3]]),
    });
    expect(activeList.map((c) => c.id)).toEqual(["c4", "c3"]);
    const electronics = activeList.find((c) => c.id === "c3");
    expect(electronics?.productCount).toBe(5);
    expect(electronics?.subcategories[0]?.productCount).toBe(3);
  });

  it("transforms Cloudinary URLs to WebP delivery format", () => {
    expect(
      getOptimizedImageUrl("https://res.cloudinary.com/demo/image/upload/v1/sample.jpg", 400),
    ).toBe("https://res.cloudinary.com/demo/image/upload/f_webp,q_auto,w_400,c_limit/v1/sample.jpg");
    expect(getOptimizedImageUrl("https://example.com/img.png", 400)).toBe("https://example.com/img.png");
  });
});
