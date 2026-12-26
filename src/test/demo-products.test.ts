import { beforeEach, describe, expect, it } from "vitest";
import { demoProducts } from "@/lib/demo-data";
import { getDemoProductCards, getDemoProducts, saveDemoProduct, updateDemoProduct } from "@/lib/demo-products";

describe("demo seller product approval", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("provides at least three pictured products in each demo category", () => {
    const categories = new Set(demoProducts.map((product) => product.category.slug));
    for (const slug of categories) {
      const products = demoProducts.filter((product) => product.category.slug === slug);
      expect(products.length).toBeGreaterThanOrEqual(3);
      expect(products.every((product) => product.images.length > 0)).toBe(true);
    }
  });

  it("labels approved sample cards as previews and filters by category", () => {
    const cards = getDemoProductCards(demoProducts);
    const electronics = getDemoProductCards(demoProducts, "electronics");

    expect(cards.length).toBe(
      demoProducts.filter((product) => product.status === "approved" && product.is_active).length,
    );
    expect(cards.every((card) => card.preview)).toBe(true);
    expect(
      electronics.every(
        (card) => demoProducts.find((product) => product.id === card.id)?.category.slug === "electronics",
      ),
    ).toBe(true);
  });

  it("keeps a seller submission out of the public catalogue until approval", () => {
    const submission = {
      ...demoProducts[0]!,
      id: "demo-new-product",
      name: "Seller's new listing",
      seller_id: "demo-seller",
      status: "pending",
      is_active: false,
    };

    saveDemoProduct(submission);
    expect(
      getDemoProducts().some(
        (product) =>
          product.id === submission.id && product.status === "approved" && product.is_active,
      ),
    ).toBe(false);

    expect(updateDemoProduct(submission.id, { status: "approved", is_active: true })).toBe(true);
    expect(
      getDemoProducts().some(
        (product) =>
          product.id === submission.id && product.status === "approved" && product.is_active,
      ),
    ).toBe(true);
  });

  it("keeps rejected submissions hidden", () => {
    const submission = {
      ...demoProducts[0]!,
      id: "demo-rejected-product",
      status: "pending",
      is_active: false,
    };
    saveDemoProduct(submission);

    updateDemoProduct(submission.id, {
      status: "rejected",
      is_active: false,
      rejection_reason: "Please add accurate product details.",
    });

    expect(
      getDemoProducts().some(
        (product) =>
          product.id === submission.id && product.status === "approved" && product.is_active,
      ),
    ).toBe(false);
    expect(
      getDemoProducts().find((product) => product.id === submission.id)?.rejection_reason,
    ).toBe("Please add accurate product details.");
  });
});
